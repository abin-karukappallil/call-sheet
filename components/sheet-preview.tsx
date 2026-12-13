import { CalendarDays, Clapperboard, Clock3, MapPin, UsersRound } from "lucide-react";
import { formatShootDate, formatTime, type CallSheet } from "@/lib/call-sheet";

export function SheetPreview({ sheet }: { sheet: CallSheet }) {
  const { details } = sheet;
  const scenes = [...sheet.scenes].sort((first, second) => first.time.localeCompare(second.time));
  const cast = [...sheet.cast].sort((first, second) => first.time.localeCompare(second.time));

  return (
    <article className="sheet-paper" aria-labelledby="sheet-title">
      <header className="sheet-masthead">
        <div className="masthead-title">
          <Clapperboard size={21} strokeWidth={1.8} aria-hidden="true" />
          <h2 id="sheet-title">Call sheet</h2>
        </div>
        <div className="masthead-call">
          <span className="sheet-label">General call</span>
          {details.callTime
            ? <time dateTime={details.callTime}>{formatTime(details.callTime)}</time>
            : <span className="call-pending" aria-label="General call time pending">—</span>}
        </div>
      </header>

      <dl className="sheet-details">
        <div>
          <dt className="sheet-label"><CalendarDays size={14} aria-hidden="true" /> Shoot date</dt>
          <dd>{details.date ? <time dateTime={details.date}>{formatShootDate(details.date)}</time> : "Date pending"}</dd>
        </div>
        <div>
          <dt className="sheet-label"><MapPin size={14} aria-hidden="true" /> Location</dt>
          <dd>{details.location.trim() || "Location pending"}</dd>
        </div>
      </dl>

      <div className="sheet-body">
        <section aria-labelledby="sheet-scenes-heading">
          <h3 className="schedule-heading" id="sheet-scenes-heading"><Clapperboard size={17} aria-hidden="true" /> Scene schedule</h3>
          <table className="schedule-table scene-table" aria-labelledby="sheet-scenes-heading">
            <thead>
              <tr><th scope="col">Shoot time</th><th scope="col">Scene</th><th scope="col">Description</th></tr>
            </thead>
            <tbody>
              {scenes.length ? scenes.map((scene) => (
                <tr key={scene.id}>
                  <td><time dateTime={scene.time}>{formatTime(scene.time)}</time></td>
                  <td><span className="scene-number">{scene.number}</span></td>
                  <td>{scene.description}</td>
                </tr>
              )) : <tr><td colSpan={3} className="empty-row">No scenes scheduled yet.</td></tr>}
            </tbody>
          </table>
        </section>

        <section aria-labelledby="sheet-cast-heading">
          <h3 className="schedule-heading" id="sheet-cast-heading"><UsersRound size={17} aria-hidden="true" /> Cast calls</h3>
          <table className="schedule-table" aria-labelledby="sheet-cast-heading">
            <thead>
              <tr><th scope="col">Call time</th><th scope="col">Actor</th><th scope="col">Character</th></tr>
            </thead>
            <tbody>
              {cast.length ? cast.map((member) => (
                <tr key={member.id}>
                  <td><time dateTime={member.time}>{formatTime(member.time)}</time></td>
                  <td className="font-semibold">{member.actor}</td>
                  <td>{member.character}</td>
                </tr>
              )) : <tr><td colSpan={3} className="empty-row">No cast calls added yet.</td></tr>}
            </tbody>
          </table>
        </section>
      </div>
      <footer className="sheet-footer">
        <Clock3 size={14} aria-hidden="true" /> All times are local to the shoot location.
      </footer>
    </article>
  );
}
