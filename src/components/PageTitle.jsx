export default function PageTitle({ title, sub }) {
  return (
    <header className="page-title">
      <h1>{title}</h1>
      {sub && <p>{sub}</p>}
    </header>
  );
}
