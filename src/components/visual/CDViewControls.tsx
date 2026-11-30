"use client";

import { useId } from "react";
import { Disc3, RotateCcw } from "lucide-react";
import { CD_VIEW_CONTROLS } from "./cdViewSettings";
import { useCDViewSettings } from "./useCDViewSettings";

const GROUPS = [...new Set(CD_VIEW_CONTROLS.map((control) => control.group))];

export function CDViewControls() {
  const id = useId();
  const { settings, updateSetting, resetSettings } = useCDViewSettings();

  return (
    <section className="dm-cd-controls" aria-labelledby={`${id}-heading`}>
      <div className="dm-cd-controls-heading">
        <h2 id={`${id}-heading`}><Disc3 aria-hidden="true" />CD view</h2>
        <button type="button" onClick={resetSettings}><RotateCcw aria-hidden="true" />Reset</button>
      </div>
      <p>Updates live in CD view. Settings stay on this device.</p>
      {GROUPS.map((group) => (
        <fieldset key={group}>
          <legend>{group}</legend>
          {CD_VIEW_CONTROLS.filter((control) => control.group === group).map((control) => {
            const labelId = `${id}-${control.key}-label`;
            return (
              <div className="dm-cd-control" key={control.key}>
                <label id={labelId} htmlFor={`${id}-${control.key}`}>{control.label}</label>
                <div className="dm-cd-control-value">
                  <input
                    type="number"
                    aria-labelledby={labelId}
                    min={control.min}
                    max={control.max}
                    step={control.step}
                    value={settings[control.key]}
                    onChange={(event) => updateSetting(control.key, event.currentTarget.valueAsNumber)}
                  />
                  <span aria-hidden="true">{control.unit}</span>
                </div>
                <input
                  id={`${id}-${control.key}`}
                  type="range"
                  min={control.min}
                  max={control.max}
                  step={control.step}
                  value={settings[control.key]}
                  aria-valuetext={`${settings[control.key]} ${control.unit}`}
                  onChange={(event) => updateSetting(control.key, event.currentTarget.valueAsNumber)}
                />
              </div>
            );
          })}
        </fieldset>
      ))}
    </section>
  );
}
