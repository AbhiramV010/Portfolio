// Titles are burned in by a laser that crosses the chip once.
export default function PageTitle({ title, sub }) {
  return (
    <header className="page-title">
      <h1>
        <span className="etched">{title}</span>
        <span className="laser" aria-hidden="true" />
      </h1>
      {sub && <p>{sub}</p>}
    </header>
  );
}
