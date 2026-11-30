// A row of tabs. Click one to switch what's shown underneath.
//
// Usage:
//   <Tabs tabs={[{ id: "buildings", label: "Buildings" }, { id: "board", label: "Board" }]}
//         current={tab} onChange={setTab} />

interface Tab {
  id: string;
  label: string;
}

interface TabsProps {
  tabs: Tab[];
  current: string; // id of the tab that's open
  onChange: (id: string) => void;
}

export function Tabs({ tabs, current, onChange }: TabsProps) {
  return (
    <div className="tabs" role="tablist">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          role="tab"
          aria-selected={tab.id === current}
          className={`tab ${tab.id === current ? "current" : ""}`}
          onClick={() => onChange(tab.id)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
