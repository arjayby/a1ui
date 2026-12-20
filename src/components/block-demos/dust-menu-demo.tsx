import { DustMenu } from "@/registry/blocks/dust-menu";

const items = [
  { id: "showcase", label: "Showcase", href: "/showcase" },
  { id: "basics", label: "Basics", href: "/basics" },
  { id: "extras", label: "Extras", href: "/extras" },
  { id: "agents", label: "For agents", href: "/agents" },
];

export function DustMenuDemo() {
  return (
    <>
      <div className="not-prose demo-frame dust-menu-demo">
        <DustMenu items={items} ariaLabel="Dust Menu demo" className="dust-menu-demo-menu" />
      </div>
      <p className="demo-caption text-center">Move over the words to clear the dust. Each one is a link.</p>
    </>
  );
}
