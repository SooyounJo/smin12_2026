// role pills and topic line, shown under the cover photo
export default function ProjectInfo({ project, rolesHeading = project.roleH || 'Team Project Role' }) {
  return (
    <>
      {project.role && (
        <div className="role">
          <h2>{rolesHeading}</h2>
          <div className="pills">{project.role.map(r => <span key={r}>{r}</span>)}</div>
        </div>
      )}
      {project.topic && (
        <div className="topic">
          <h2>Topic</h2>
          <p>{project.topic}</p>
        </div>
      )}
    </>
  );
}
