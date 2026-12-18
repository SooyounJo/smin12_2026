import { CONCEPT, TOPIC, FLOW, MODES, MODEL_SRC, VIEW } from '@/data/alertBlur';
import ConceptSection from './ConceptSection';
import TopicSection from './TopicSection';
import ViewSection from './ViewSection';
import SwapFlow from '../SwapFlow';

export default function AlertBlurPages({ project }) {
  return (
    <>
      <ConceptSection title={project.title} concept={CONCEPT} />
      <TopicSection title={project.title} topic={TOPIC} modes={MODES} modelSrc={MODEL_SRC} />
      <SwapFlow title={`${project.title} : Flow`} steps={FLOW} />
      <ViewSection title={`${project.title} : View`} view={VIEW} />
    </>
  );
}
