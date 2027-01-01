import PageTitle from "../components/PageTitle";
import BackButton from "../components/BackButton";
import { Arrow } from "../components/icons";
import { PROJECTS } from "../data/projects";
import "./ProjectDetail.css";

// An .mp4 in public/media plays inline with `photo` as its poster; other media URLs are
// embeds. With no media, the photo stands alone.
function Media({ name, mediaSrc, photo }) {
  if (mediaSrc?.endsWith(".mp4")) {
    return (
      <video
        className="detail-file"
        src={mediaSrc}
        poster={photo?.src}
        width={photo?.width}
        height={photo?.height}
        aria-label={`${name} demo`}
        preload="metadata"
        controls
        loop
        muted
        playsInline
      />
    );
  }
  if (mediaSrc) {
    return (
      <div className="detail-media">
        <iframe
          src={mediaSrc}
          title={`${name} demo`}
          loading="lazy"
          allow="accelerometer; clipboard-write; encrypted-media; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  }
  return <img className="detail-file" src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} />;
}

export default function ProjectDetail({ slug, morph, onBack }) {
  const project = PROJECTS.find((p) => p.slug === slug);

  if (!project) {
    return (
      <div className="page">
        <BackButton onBack={onBack} />
      </div>
    );
  }

  const { name, accolade, year, stack = [], desc, actions, mediaSrc, photo } = project;
  const hasMedia = Boolean(mediaSrc || photo);

  return (
    <>
      <PageTitle title={name} sub={`${year}${accolade ? ` · ${accolade}` : ""}`} />

      <div className="page">
        <BackButton onBack={onBack} />

        <div className={`detail${hasMedia ? " detail--media" : ""}`}>
          <div className="detail-copy">
            <p className="detail-desc">{desc}</p>

            {actions?.length > 0 && (
              <div className="detail-actions">
                {actions.map((act) => (
                  <a
                    key={act.href}
                    className="action"
                    href={act.href}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {act.label}
                    <Arrow dir="external" />
                  </a>
                ))}
              </div>
            )}

            <div className="tags">
              {stack.map((tech) => (
                <span key={tech} className="tag">{tech}</span>
              ))}
            </div>
          </div>

          {hasMedia && (
            <div className="detail-window" style={{ viewTransitionName: morph === slug ? "window" : undefined }}>
              <Media name={name} mediaSrc={mediaSrc} photo={photo} />
            </div>
          )}
        </div>
      </div>
    </>
  );
}
