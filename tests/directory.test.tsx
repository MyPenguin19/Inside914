import { afterEach, expect, test, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { DirectoryCompany, DirectoryCreateInput, DirectoryProfileInput, companyStage, directoryQuery, filterDirectory, safeDirectoryWebsite, directoryVisibility, directoryListingStatus, isDirectoryListed } from "@/lib/directory";
import { ContactForm } from "@/components/checkout/contact-form";
import { DirectoryWebsiteLink } from "@/components/marketing/directory-website-link";
import { DirectoryProfileForm } from "@/components/admin/directory-profile-form";
import { DirectoryCreateForm } from "@/components/admin/directory-create-form";
vi.mock("@/app/admin/directory-actions",()=>({saveDirectoryProfile:vi.fn(async()=>({})),createDirectoryCompany:vi.fn(async()=>({}))}));

afterEach(cleanup);
test("direct company creation requires explicit consent and a private contact email",()=>{
  const input={businessName:"Local business",description:"",website:"example.com",categoryId:"asbestos-testing",contactName:"",email:"info@example.com",phone:"",consent:true,note:"Owner requested listing"};
  expect(DirectoryCreateInput.safeParse(input).success).toBe(true);
  expect(DirectoryCreateInput.safeParse({...input,consent:false}).success).toBe(false);
  expect(DirectoryCreateInput.safeParse({...input,email:"not-an-email"}).success).toBe(false);
  render(<DirectoryCreateForm categories={[{id:"asbestos-testing",name:"Asbestos testing"}]}/>);
  const checkbox=screen.getByRole("checkbox") as HTMLInputElement;
  expect(checkbox.checked).toBe(false);expect(checkbox.required).toBe(true);
  expect(screen.getByRole("button",{name:"Add to directory"})).toBeTruthy();
  expect(screen.getByText(/creates no reservation, campaign or invoice/)).toBeTruthy();
});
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
const company: DirectoryCompany={id:"11111111-1111-4111-8111-111111111111",business_name:"Local plumber",description:"",website:null,category_id:"plumbing",contact_name:"Private contact",email:"private@example.com",phone:"9145550123",opted_in_at:null,listing_enabled:true,listing_override:false,qualified_count:0,reservations:[{id:"11111111-1111-4111-8111-111111111112",reference:"TEST",campaign:"January",area:"Central",booking_status:"reserved",campaign_status:"open",invoice_status:"unbilled"}]};
test("manual visibility still requires consent and never changes the actual advertiser stage",()=>{
  const manual={...company,listing_override:true,opted_in_at:"2026-12-07T00:00:00Z"};
  expect(isDirectoryListed(manual)).toBe(true);
  expect(directoryListingStatus(manual)).toBe("Listed manually");
  expect(directoryVisibility(manual)).toBe("listed");
  expect(companyStage(manual)).toBe("awaiting");
  const canceled={...manual,reservations:manual.reservations.map(r=>({...r,campaign_status:"cancelled"}))};
  expect(companyStage(canceled)).toBe("inactive");expect(isDirectoryListed(canceled)).toBe(true);
  expect(isDirectoryListed({...manual,opted_in_at:null})).toBe(false);
  expect(directoryListingStatus({...manual,opted_in_at:null})).toBe("No directory consent");
  expect(isDirectoryListed({...manual,listing_enabled:false})).toBe(false);
  expect(directoryVisibility({...manual,listing_enabled:false})).toBe("hidden");
  expect(isDirectoryListed({...manual,listing_override:false})).toBe(false);
  expect(directoryVisibility({...manual,listing_override:false})).toBe("automatic");
});
test("manual publication input requires consent and a valid visibility choice",()=>{
  const input={id:company.id,businessName:"Local plumber",description:"",website:"",categoryId:"plumbing",visibility:"listed",consent:false,note:"Owner requested listing"};
  expect(DirectoryProfileInput.safeParse(input).success).toBe(false);
  expect(DirectoryProfileInput.safeParse({...input,consent:true}).success).toBe(true);
  for(const visibility of ["automatic","hidden"])expect(DirectoryProfileInput.safeParse({...input,visibility}).success).toBe(true);
  expect(DirectoryProfileInput.safeParse({...input,consent:true,visibility:"published"}).success).toBe(false);
});
test.each(["automatic","listed","hidden"])("admin can review %s visibility without payment fields",visibility=>{
  render(<DirectoryProfileForm company={{...company,listing_enabled:visibility!=="hidden",listing_override:visibility==="listed",opted_in_at:"2026-12-07T00:00:00Z"}} categories={[{id:"plumbing",name:"Plumbing"}]}/>);
  expect((screen.getByRole("combobox",{name:"Directory visibility"}) as HTMLSelectElement).value).toBe(visibility);
  expect(screen.getByRole("option",{name:/Listed manually/})).toBeTruthy();
  expect(screen.getByText(/do not change payment status/)).toBeTruthy();
  expect(screen.queryByLabelText(/Invoice status/)).toBeNull();
});
test("saved visibility refreshes the admin form instead of leaving an old default",()=>{
  const categories=[{id:"plumbing",name:"Plumbing"}];
  const view=render(<DirectoryProfileForm company={company} categories={categories}/>);
  const selected=()=>(screen.getByRole("combobox",{name:"Directory visibility"}) as HTMLSelectElement).value;
  expect(selected()).toBe("automatic");
  view.rerender(<DirectoryProfileForm company={{...company,listing_override:true}} categories={categories}/>);
  expect(selected()).toBe("listed");
  view.rerender(<DirectoryProfileForm company={{...company,listing_enabled:false}} categories={categories}/>);
  expect(selected()).toBe("hidden");
});
test("preferred businesses persist across ended campaigns, while unpaid contacts remain private leads",()=>{
  expect(companyStage(company)).toBe("awaiting");
  const inactive={...company,reservations:company.reservations.map(r=>({...r,campaign_status:"cancelled"}))};
  expect(companyStage(inactive)).toBe("inactive");
  expect(companyStage({...inactive,qualified_count:1})).toBe("preferred");
  expect(companyStage({...company,reservations:company.reservations.map(r=>({...r,invoice_status:"refunded"}))})).toBe("inactive");
});
test.each(["javascript:alert(1)","data:text/html,hello","https://user:secret@example.com","https://localhost","https://127.0.0.1","https://example.com/<script>"])("rejects unsafe directory website %s",value=>{
  expect(safeDirectoryWebsite(value)).toBeNull();
  expect(DirectoryProfileInput.safeParse({id:company.id,businessName:"Business",description:"",website:value,categoryId:"plumbing",visibility:"automatic",consent:true,note:"Test"}).success).toBe(false);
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
