import PageTitle from "../components/PageTitle";
import BackButton from "../components/BackButton";
import { Arrow } from "../components/icons";
import { RESUME_DRIVE_URL, RESUME_PREVIEW_URL } from "../nav";
import "./Resume.css";

export default function Resume({ onBack }) {
  return (
    <>
      <PageTitle title="Resume" />
      <div className="page">
        <div className="resume-tools">
          <BackButton onBack={onBack} />
          <a className="action" href={RESUME_DRIVE_URL} target="_blank" rel="noopener noreferrer">
            Open in Drive
            <Arrow dir="external" />
          </a>
        </div>
        <iframe className="resume-frame" src={RESUME_PREVIEW_URL} title="Resume preview" />
      </div>
    </>
  );
}
