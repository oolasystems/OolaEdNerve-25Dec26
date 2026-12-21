import { useState } from "react";
import { Archive, Check, Edit3, Plus, Printer, Search, Trash2 } from "lucide-react";
import { Button, ButtonGroup, IconButton } from "./Button";
import { Checkbox, Radio, Switch } from "./ChoiceControls";
import { Input, Select, Textarea } from "./Input";
import { SegmentedControl } from "./SegmentedControl";

/**
 * Temporary developer gallery for checking shared controls in light/dark/system
 * themes. It has no module-specific CSS and can be mounted on a dev-only route.
 */
export function ControlGallery() {
  const [segment, setSegment] = useState("all");
  const [checked, setChecked] = useState(true);
  const [radio, setRadio] = useState("one");
  const [enabled, setEnabled] = useState(true);

  return (
    <main className="control-gallery surface-card">
      <header className="control-gallery-header">
        <div>
          <h1>Shared UI controls</h1>
          <p>Control styles preview. Switch the application theme to inspect each appearance.</p>
        </div>
      </header>

      <section className="control-gallery-section">
        <h2>Button styles</h2>
        <div className="control-gallery-grid">
          <Button variant="filled" icon={Plus}>Filled</Button>
          <Button variant="smooth" tone="success" icon={Check}>Smooth</Button>
          <Button variant="outline" tone="info" icon={Search}>Outline</Button>
          <Button variant="raised" tone="purple" icon={Printer}>Raised</Button>
          <Button variant="ghost" icon={Archive}>Ghost</Button>
        </div>
      </section>

      <section className="control-gallery-section">
        <h2>Semantic soft actions</h2>
        <div className="control-gallery-grid">
          <Button variant="soft" tone="success" icon={Plus}>Add Record</Button>
          <Button variant="soft" tone="info" icon={Edit3}>Edit</Button>
          <Button variant="soft" tone="purple" icon={Printer}>Print</Button>
          <Button variant="soft" tone="danger" icon={Trash2}>Delete</Button>
        </div>
      </section>

      <section className="control-gallery-section">
        <h2>Icon buttons and sizes</h2>
        <div className="control-gallery-row">
          <IconButton icon={Edit3} label="Edit" tone="info" size="sm" />
          <IconButton icon={Printer} label="Print" tone="purple" />
          <IconButton icon={Trash2} label="Delete" tone="danger" size="lg" />
          <Button size="sm">Small</Button>
          <Button size="md">Medium</Button>
          <Button size="lg">Large</Button>
          <ButtonGroup label="Grouped actions"><Button variant="outline">Back</Button><Button variant="filled">Continue</Button></ButtonGroup>
        </div>
      </section>

      <section className="control-gallery-section">
        <h2>Text controls</h2>
        <div className="control-gallery-form-grid">
          <label className="control-gallery-field">Text input<Input placeholder="Enter a value" /></label>
          <label className="control-gallery-field">Dropdown<Select defaultValue=""><option value="" disabled>Select an option</option><option value="one">Option one</option><option value="two">Option two</option></Select></label>
          <label className="control-gallery-field control-gallery-span">Textarea<Textarea rows={3} placeholder="Write a note..." /></label>
        </div>
      </section>

      <section className="control-gallery-section">
        <h2>Selection controls</h2>
        <div className="control-gallery-row">
          <Checkbox checked={checked} onChange={(event) => setChecked(event.target.checked)} label="Checkbox" description="Select an independent option" />
          <Radio checked={radio === "one"} onChange={() => setRadio("one")} name="gallery-radio" label="Radio one" />
          <Radio checked={radio === "two"} onChange={() => setRadio("two")} name="gallery-radio" label="Radio two" />
          <Switch checked={enabled} onChange={(event) => setEnabled(event.target.checked)} label="Switch" description="Enable or disable a setting" />
        </div>
      </section>

      <section className="control-gallery-section">
        <h2>Segmented control</h2>
        <SegmentedControl value={segment} onChange={setSegment} ariaLabel="Gallery filter" options={[
          { value: "all", label: "All" },
          { value: "active", label: "Active" },
          { value: "archived", label: "Archived" },
        ]} />
      </section>
    </main>
  );
}

export default ControlGallery;
