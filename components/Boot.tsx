/** The switch from the logo. It flips from off to on while the platform opens; `still` holds it off. */
export default function Boot({ still }: { still?: boolean }) {
  return (
    <div className={`p-loading ${still ? "still" : ""}`} role="status" aria-label="Opening Nightshift">
      <span className="boot-switch" aria-hidden><i /></span>
    </div>
  );
}
