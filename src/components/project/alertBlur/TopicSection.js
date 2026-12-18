import { useState } from 'react';
import Cols from '../Cols';
import SnapPoints from '../SnapPoints';

// first screen: the 3D model with the topic; scrolling on moves the model aside and shows the notification screens.
// picking a screen plays its video on the model's LED panel (read by lib/nudgeModel from data-vid)
export default function TopicSection({ title, topic, modes, modelSrc }) {
  const [active, setActive] = useState(0);

  return (
    <section className="nmAngle">
      <div className="pin">
        <h2 className="ptitle rv">
          <span className="t1">{title} : Topic</span>
          <span className="t2">{title} : UI</span>
        </h2>
        <div className="stage" aria-label={`3D model of ${title}, drag to rotate`}>
          <canvas className="nm3d" data-src={modelSrc} data-vid={modes[active].video} />
        </div>
        <div className="mpick" role="group" aria-label="Notification screens">
          {modes.map((m, i) => (
            <button
              key={m.label}
              type="button"
              className={i === active ? 'on' : undefined}
              style={{ transitionDelay: `${0.1 + i * 0.08}s` }}
              onClick={() => setActive(i)}
            >
              <img src={m.thumb} alt="" />
              <span>{m.label}</span>
            </button>
          ))}
        </div>
        <div className="tx">
          <p className="big rv">{topic.heading[0]}<br />{topic.heading[1]}</p>
          <Cols rows={topic.cols} />
        </div>
      </div>
      <SnapPoints screens={2} />
    </section>
  );
}
