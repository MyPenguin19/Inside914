const paths = {
  home: "M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-8H9v8H4a1 1 0 0 1-1-1z",
  campaign: "M4 4.5h16q2 0 2 2v11q0 2-2 2H4q-2 0-2-2v-11q0-2 2-2ZM13 8v8m3-6h3m-3 3h2M5 9h5v5H5z",
  people: "M16 20v-1a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v1m20 0v-1a5 5 0 0 0-4-4.9M9 3.5a3.75 3.75 0 1 0 .01 0Zm7 .2a3.7 3.7 0 0 1 0 7.1",
  image: "M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM3 17l5-5 4 4 5-6 4 5M9 7.5a1 1 0 1 0 .01 0Z",
  invoice: "M5 3l3 1.5L12 3l4 1.5L19 3v18l-3-1.5L12 21l-4-1.5L5 21ZM9 9h6m-6 4h6m-6 3h3",
  directory: "M5 5q0-2 2-2h12v18H7q-2 0-2-2zM3 8h4m-4 4h4m-4 4h4m3-2a3 3 0 0 1 6 0m-3-7a2 2 0 1 0 .01 0Z",
  route: "M8 6h9a3 3 0 0 1 0 6H7a3 3 0 0 0 0 6h9M3 6a2.5 2.5 0 1 0 5 0 2.5 2.5 0 0 0-5 0ZM16 18a2.5 2.5 0 1 0 5 0 2.5 2.5 0 0 0-5 0Z",
  pin: "M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0ZM9 10a3 3 0 1 0 6 0 3 3 0 0 0-6 0Z",
  settings: "M3 7h4m5 0h9M3 17h9m5 0h4M7 7a2.5 2.5 0 1 0 5 0 2.5 2.5 0 0 0-5 0Zm5 10a2.5 2.5 0 1 0 5 0 2.5 2.5 0 0 0-5 0Z",
  arrow: "M4 12h16m-6-6 6 6-6 6",
  right: "m9 6 6 6-6 6",
  plus: "M5 12h14M12 5v14",
  search: "M18 10.5a7.5 7.5 0 1 0-15 0 7.5 7.5 0 1 0 15 0Zm-2 5.5 5 5",
  clock: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 7v5l3 2",
  check: "m5 12 4 4L19 6",
  logout: "M10 4H4v16h6m-1-8h12m-5-5 5 5-5 5",
};

export type AdminIconName = keyof typeof paths;

export function AdminIcon({ name, className = "size-[18px]" }: { name: AdminIconName; className?: string }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
    strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`}>
    <path d={paths[name]} />
  </svg>;
}
