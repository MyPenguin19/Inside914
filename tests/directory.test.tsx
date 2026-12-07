import { afterEach, expect, test, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { DirectoryCompany, DirectoryProfileInput, companyStage, directoryQuery, filterDirectory, safeDirectoryWebsite } from "@/lib/directory";
import { ContactForm } from "@/components/checkout/contact-form";
import { DirectoryWebsiteLink } from "@/components/marketing/directory-website-link";

afterEach(cleanup);
test.each(["https://example.com", "http://example.com/services", "https://example.com/?ref=inside914"])("directory business link stays followable for %s", website => {
  render(<DirectoryWebsiteLink businessName="Local plumber" website={website} />);
  const link = screen.getByRole("link", { name: "Visit Local plumber website (opens in a new tab)" }) as HTMLAnchorElement;
  expect(link.href).toBe(new URL(website).href);
  expect(link.target).toBe("_blank");
  expect(link.rel).toBe("noopener");
  for (const restriction of ["nofollow", "sponsored", "ugc"]) expect(link.relList.contains(restriction)).toBe(false);
});
test.each([null, "", "javascript:alert(1)", "https://user:secret@example.com"])("does not render an absent or unsafe business link: %s", website => {
  render(<DirectoryWebsiteLink businessName="Local plumber" website={website} />);
  expect(screen.queryByRole("link")).toBeNull();
});
const company: DirectoryCompany={id:"11111111-1111-4111-8111-111111111111",business_name:"Local plumber",description:"",website:null,category_id:"plumbing",contact_name:"Private contact",email:"private@example.com",phone:"9145550123",opted_in_at:null,listing_enabled:true,qualified_count:0,reservations:[{id:"11111111-1111-4111-8111-111111111112",reference:"TEST",campaign:"January",area:"Central",booking_status:"reserved",campaign_status:"open",invoice_status:"not_sent"}]};
test("preferred businesses persist across ended campaigns, while unpaid contacts remain private leads",()=>{
  expect(companyStage(company)).toBe("awaiting");
  const inactive={...company,reservations:company.reservations.map(r=>({...r,campaign_status:"cancelled"}))};
  expect(companyStage(inactive)).toBe("inactive");
  expect(companyStage({...inactive,qualified_count:1})).toBe("preferred");
  expect(companyStage({...company,reservations:company.reservations.map(r=>({...r,invoice_status:"refunded"}))})).toBe("inactive");
});
test.each(["javascript:alert(1)","data:text/html,hello","https://user:secret@example.com","https://localhost","https://127.0.0.1","https://example.com/<script>"])("rejects unsafe directory website %s",value=>{
  expect(safeDirectoryWebsite(value)).toBeNull();
  expect(DirectoryProfileInput.safeParse({id:company.id,businessName:"Business",description:"",website:value,categoryId:"plumbing",enabled:true,consent:true,note:"Test"}).success).toBe(false);
});
test("normalizes public websites and permits deliberate link removal",()=>{
  expect(safeDirectoryWebsite("example.com/path?ref=inside914")).toBe("https://example.com/path?ref=inside914");
  expect(safeDirectoryWebsite("")).toBe("");
});
test("directory filters intersect category and area and search is case-insensitive",()=>{
  const a={id:company.id,business_name:"Hudson Plumbing",description:"Drain repairs",website:"https://example.com",category_id:"plumbing",category_name:"Plumbing",areas:["Central Westchester"]};
  const b={...a,id:"other",business_name:"Bakery",description:"Bread",category_id:"bakery",category_name:"Bakery",areas:["Eastern Westchester"]};
  expect(filterDirectory([a,b],directoryQuery({q:" DRAIN ",category:"plumbing",area:"Central Westchester"}))).toEqual([a]);
  expect(filterDirectory([a,b],directoryQuery({category:"plumbing",area:"Eastern Westchester"}))).toEqual([]);
  expect(directoryQuery({q:["unexpected"],page:"Infinity"})).toEqual({q:"",category:"",area:"",page:1});
});
test("directory consent is optional and unchecked for a new invoice booking; absent from historical card checkout",()=>{
  const props={action:vi.fn(async()=>({})),initial:{businessName:"",contactName:"",email:"",phone:"",website:"",category:""},submitLabel:"Continue to artwork"};
  const view=render(<ContactForm {...props} directoryOptIn={false}/>);
  const checkbox=screen.getByRole("checkbox",{name:/Westchester Business Directory/}) as HTMLInputElement;
  expect(checkbox.checked).toBe(false);expect(checkbox.required).toBe(false);
  expect(screen.getByText(/email and phone stay private/)).toBeTruthy();
  // Next refreshes the saved preference when the customer returns from artwork.
  view.rerender(<ContactForm {...props} directoryOptIn={true}/>);
  expect((screen.getByRole("checkbox") as HTMLInputElement).checked).toBe(true);
  view.rerender(<ContactForm {...props} directoryOptIn={false}/>);
  expect((screen.getByRole("checkbox") as HTMLInputElement).checked).toBe(false);
  view.rerender(<ContactForm {...props}/>);
  expect(screen.queryByRole("checkbox")).toBeNull();
});
