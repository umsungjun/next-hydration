'use client';

import { useState } from 'react';
import { demos } from '../lib/demos';
import { BASE_PATH } from '../lib/site';

export default function DemoPicker() {
  const [selected, setSelected] = useState(demos[0]);
  return (
    <div className="demo">
      <div className="demo-list" role="group" aria-label="Causes">
        {demos.map((demo) => (
          <button
            key={demo.name}
            type="button"
            aria-pressed={demo === selected}
            onClick={() => setSelected(demo)}
          >
            <strong>{demo.title}</strong>
            <span>{demo.description}</span>
          </button>
        ))}
      </div>
      <iframe
        key={selected.name}
        src={`${BASE_PATH}/demo/${selected.name}/`}
        title={`Example page: ${selected.title}`}
        loading="lazy"
      />
    </div>
  );
}
