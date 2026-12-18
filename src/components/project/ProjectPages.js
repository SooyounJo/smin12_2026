import AlertBlurPages from './alertBlur/AlertBlurPages';
import EndSection from './EndSection';

const PAGE_SETS = {
  nudge: AlertBlurPages,
};

// everything that scrolls after a project's cover; hidden until the project is opened
export default function ProjectPages({ project, endLabel }) {
  const Pages = PAGE_SETS[project.pages];
  return (
    <div id="pages" aria-label="Project">
      {Pages && <Pages project={project} />}
      <EndSection label={endLabel} />
    </div>
  );
}
