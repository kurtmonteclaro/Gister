import { Braces, Check, CodeXml, GitBranch } from "lucide-react";

// A decorative source-file diagram. The local shell has no repository data.
export function ReviewArt() {
  return (
    <div aria-hidden="true" className="review-art">
      <div className="art-mesh" />
      <div className="art-orbit orbit-one" />
      <div className="art-orbit orbit-two" />
      <div className="art-tile branch-tile">
        <GitBranch size={22} />
      </div>
      <div className="art-files">
        <div className="art-file file-back" />
        <div className="art-file file-middle" />
        <div className="art-file file-front">
          <div className="file-title">
            <CodeXml size={14} />
            <span>source.ts</span>
            <i />
            <i />
          </div>
          <div className="file-lines">
            <span>
              <b>1</b>
              <i />
              <em />
              <u />
            </span>
            <span>
              <b>2</b>
              <u />
              <i />
              <em />
            </span>
            <span>
              <b>3</b>
              <em />
              <u />
            </span>
            <span>
              <b>4</b>
              <i />
              <em />
            </span>
          </div>
          <div className="art-check">
            <Check size={16} strokeWidth={3} />
          </div>
        </div>
      </div>
      <div className="art-tile braces-tile">
        <Braces size={19} />
      </div>
    </div>
  );
}
