import { beforeEach, expect, test, vi } from "vitest";
const {auth, storageClient}=vi.hoisted(()=>({auth:vi.fn(),storageClient:vi.fn()}));
vi.mock("@/lib/admin/auth",()=>({requireAdmin:auth}));
vi.mock("@/lib/supabase/admin",()=>({createAdminClient:storageClient}));
vi.mock("next/cache",()=>({revalidatePath:vi.fn()}));
import { recordPrinterStage } from "@/app/admin/operations-actions";
let rpc:ReturnType<typeof vi.fn>,download:ReturnType<typeof vi.fn>;
const id="00000000-0000-4000-8000-000000000001";
function form(){const f=new FormData();for(const [k,v]of Object.entries({editionId:id,evidenceId:id,stage:"submitted",notes:"Printer acknowledged receipt",confirmed:"on"}))f.set(k,v);return f;}
beforeEach(()=>{
 rpc=vi.fn(async()=>({data:id,error:null}));download=vi.fn(async()=>({data:new Blob(["fixture"]),error:null}));
 const chain={select:()=>chain,eq:()=>chain,single:async()=>({data:{storage_path:`${id}/proof.pdf`},error:null})};
 auth.mockResolvedValue({supabase:{from:()=>chain,rpc}});
 storageClient.mockReset().mockReturnValue({storage:{from:(bucket:string)=>{
   expect(bucket).toBe("mailing-evidence");
   return {download};
 }}});
});
test("evidence from another campaign cannot trigger a private file read",async()=>{
 const other="00000000-0000-4000-8000-000000000002";
 const f=form();f.set("editionId",other);
 const chain={select:()=>chain,eq:vi.fn().mockReturnThis(),single:async()=>({data:null,error:{message:"No matching evidence"}})};
 auth.mockResolvedValue({supabase:{from:()=>chain,rpc}});
 expect((await recordPrinterStage({},f)).message).toContain("Upload the supporting document");
 expect(chain.eq).toHaveBeenCalledWith("id",id);
 expect(chain.eq).toHaveBeenCalledWith("edition_id",other);
 expect(storageClient).not.toHaveBeenCalled();
 expect(rpc).not.toHaveBeenCalled();
});
test("failed printer record upload never records a milestone",async()=>{
 download.mockResolvedValue({data:null,error:{message:"missing"}});
 expect((await recordPrinterStage({},form())).message).toContain("could not be verified");expect(rpc).not.toHaveBeenCalled();
});
test("printer evidence and explicit manual confirmation are required",async()=>{
 const f=form();f.delete("confirmed");expect((await recordPrinterStage({},f)).ok).not.toBe(true);expect(download).not.toHaveBeenCalled();expect(rpc).not.toHaveBeenCalled();
 expect((await recordPrinterStage({},form())).ok).toBe(true);
 expect(download).toHaveBeenCalledWith(`${id}/proof.pdf`);
 expect(rpc).toHaveBeenCalledWith("admin_record_printer_stage",{p_edition:id,p_evidence:id,p_stage:"submitted",p_notes:"Printer acknowledged receipt"});
});
test("printer milestone action authenticates before accessing storage or data",async()=>{
 auth.mockRejectedValue(new Error("Sign in"));await expect(recordPrinterStage({},form())).rejects.toThrow("Sign in");expect(download).not.toHaveBeenCalled();expect(rpc).not.toHaveBeenCalled();
});
