import { Link } from 'react-router';
import PageHeader from '../components/PageHeader';
import { ArrowRightIcon, CalendarIcon, MedalIcon } from '../components/icons';
import { useCollegeName } from '../college';
import { ui } from '../ui';

// Extra features that don't need a place in the main menu.
const TOOLS = [
  {
    to: '/achievements',
    title: 'Achievements',
    description: 'Hackathon wins, papers, sports and more from students at your college, one card at a time.',
    icon: MedalIcon,
    tone: 'bg-emerald text-emerald-ink',
  },
  {
    to: '/calendar',
    title: 'Calendar',
    description: 'Your exams by month: the official dates for your courses, and the ones you added.',
    icon: CalendarIcon,
    tone: 'bg-mint text-emerald-ink',
  },
];

export default function Tools() {
  const collegeName = useCollegeName();
  return (
    <div>
      <PageHeader title="Tools" description={`More ways to use CampusShare at ${collegeName}.`} />
      <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {TOOLS.map((t) => (
          <li key={t.to}>
            <Link
              to={t.to}
              className={`group flex h-full flex-col rounded-[28px] border-[1.5px] border-ink p-6 transition-[transform,box-shadow] duration-300 ease-out-expo hover:-translate-y-1 hover:shadow-lift motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${t.tone} ${ui.focus}`}
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-full border-[1.5px] border-ink bg-white text-ink">
                <t.icon className="h-6 w-6" />
              </span>
              <h2 className="mt-5 text-2xl font-extrabold tracking-tight">{t.title}</h2>
              <p className="mt-1 flex-1 font-medium">{t.description}</p>
              <span className="mt-5 inline-flex items-center gap-1.5 font-bold">
                Open
                <ArrowRightIcon className="h-5 w-5 transition-transform group-hover:translate-x-1 motion-reduce:transition-none" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
