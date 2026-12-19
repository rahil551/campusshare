// Sample achievements for building the swipe deck before the User service exists.
// The texts name no college or place: the app is for any institute, and every
// screen shows the signed-in student's own college name. The demo college is only an example.
// Only files in src/api/ may import this.
import type { AchievementCategory, ReactionKind } from '../types';

// Like the Achievement table: every post belongs to one college.
export type MockAchievement = {
  id: string;
  collegeId: string;
  authorId: string;
  authorName: string;
  authorBranch: string | null;
  category: AchievementCategory;
  title: string;
  detail: string | null;
  achievedOn: string;
  hasProof: boolean;
  createdAt: string;
  // Reactions from other students (sample numbers). The signed-in student's own
  // reactions are kept apart in mockMyReactions, like rows in the Reaction table.
  others: Record<ReactionKind, number>;
};

type Seed = [
  category: AchievementCategory,
  title: string,
  detail: string | null,
  author: string,
  branch: string,
  proof: boolean,
  counts: [love: number, fire: number, star: number, cheer: number],
];

const DEMO: Seed[] = [
  ['HACKATHON', 'First place at a regional hackathon', 'Built a flood-alert app that falls back to SMS where the signal is weak.', 'Ananya Das', 'CSE, 3rd year', true, [48, 31, 12, 20]],
  ['SPORTS', 'Gold in the 400 m at the inter-college meet', 'Ran 49.8 s in the final, a new college record.', 'Rohit Singh', 'ME, 2nd year', true, [62, 40, 9, 35]],
  ['RESEARCH', 'Paper accepted at an IEEE conference', 'A low-power LoRa mesh network for villages in the hills, written with our lab.', 'Meena Kharkongor', 'ECE, 4th year', true, [27, 8, 33, 19]],
  ['INTERNSHIP', 'Summer internship offer from a fintech startup', 'Backend role in Bengaluru, working on payment reconciliation.', 'Karan Mehta', 'CSE, 3rd year', false, [35, 12, 7, 41]],
  ['CULTURAL', 'Our band won the battle of the bands at Autumn Fest', 'Five originals, one folk cover, and a broken string in the last song.', 'Wanbha Lyngdoh', 'EE, 2nd year', false, [74, 52, 10, 28]],
  ['PROJECT', 'Shipped a timetable app the whole hostel uses', 'It reads the official PDF and turns it into reminders. 600 students use it now.', 'Priya Sharma', 'CSE, 2nd year', false, [22, 18, 15, 6]],
  ['HACKATHON', 'Top 10 at the Smart India Hackathon finals', 'Our team built a crop-disease checker that works offline on cheap phones.', 'Sneha Paul', 'ECE, 3rd year', true, [41, 29, 18, 24]],
  ['SPORTS', 'Captained the football team to the zonal final', 'Lost 2-1 in extra time, but it is the furthest we have ever gone.', 'Ibadahun Syiem', 'CE, 4th year', false, [55, 37, 14, 30]],
  ['RESEARCH', 'Best poster at the national materials symposium', 'Bamboo-fibre composites as a cheaper building material.', 'Daphisha Marbaniang', 'Physics, MSc', true, [19, 6, 27, 15]],
  ['CULTURAL', 'Second place in the inter-college debate', 'Motion: this house would ban homework. We argued for it and almost won.', 'Aisha Khan', 'CSE, 1st year', false, [33, 21, 11, 17]],
  ['INTERNSHIP', 'Research internship at IISc Bengaluru', 'Eight weeks on power electronics for solar micro-grids.', 'Vikram Rao', 'EE, 3rd year', true, [29, 10, 22, 26]],
  ['PROJECT', 'Open-source fix merged into a major Python library', 'A memory leak in date parsing. Three lines of code, two weeks of reading.', 'Rahul Bora', 'CSE, 3rd year', false, [24, 33, 19, 12]],
  ['HACKATHON', 'Best UI prize at a 36-hour hackathon', 'A city bus tracker with big buttons and no sign-up.', 'Nikita Roy', 'ECE, 2nd year', false, [38, 26, 9, 21]],
  ['SPORTS', 'Bronze in table tennis singles at the state championship', null, 'Lamphrang Nongrum', 'ME, 3rd year', true, [31, 15, 5, 22]],
  ['CULTURAL', 'Photograph selected for a state exhibition', 'Morning fog over the lake, taken from the college bus.', 'Esther Lalremruati', 'CE, 2nd year', false, [67, 20, 25, 13]],
  ['RESEARCH', 'Patent filed for a low-cost soil moisture sensor', 'Costs under 200 rupees to make. Tested on three farms near campus.', 'Bhaskar Deka', 'EE, 4th year', true, [26, 14, 31, 18]],
  ['PROJECT', 'Built a dictionary app for our local language', '4,000 words so far, with audio recorded by students from the hostel.', 'Tanya Gupta', 'CSE, 2nd year', false, [45, 17, 36, 14]],
  ['INTERNSHIP', 'Selected for Google Summer of Code', 'Working on accessibility in an open-source maps project.', 'Arjun Das', 'CSE, 3rd year', true, [58, 44, 20, 39]],
  ['SPORTS', 'City half marathon in under two hours', 'Trained on the hostel stairs all monsoon.', 'Karan Mehta', 'CSE, 3rd year', false, [21, 16, 8, 11]],
  ['HACKATHON', 'Finalist at a national blockchain hackathon', 'A land-records prototype for the district office.', 'Rahul Bora', 'CSE, 3rd year', false, [17, 13, 6, 9]],
  ['CULTURAL', 'Choreographed the opening act at the college fest', '42 dancers, three styles, one very long rehearsal week.', 'Sneha Paul', 'ECE, 3rd year', false, [49, 34, 12, 16]],
  ['RESEARCH', 'Summer research fellowship at IIT Guwahati', 'Studying landslide early-warning signals from rainfall data.', 'Tanya Gupta', 'CSE, 2nd year', true, [23, 9, 28, 20]],
  ['PROJECT', 'Our line-follower robot won the institute contest', 'Built from scrap parts in the robotics club room.', 'Vikram Rao', 'EE, 3rd year', false, [30, 27, 10, 15]],
  ['INTERNSHIP', 'Internship with the state IT department', 'Helping move scholarship forms online.', 'Lamphrang Nongrum', 'ME, 3rd year', false, [14, 5, 9, 12]],
  ['SPORTS', 'Won the institute rapid chess tournament', 'Seven wins out of seven.', 'Aisha Khan', 'CSE, 1st year', false, [28, 19, 7, 18]],
];

const EXAMPLE: Seed[] = [
  ['RESEARCH', 'Undergraduate thesis prize in economics', 'On how small shops price goods after a new supermarket opens nearby.', 'Sam Okafor', 'Economics, final year', true, [12, 4, 9, 7]],
  ['SPORTS', 'Rowing club won the spring regatta', null, 'Lena Fischer', 'Biology, 2nd year', false, [20, 11, 3, 14]],
  ['PROJECT', 'Built a study-room booking bot for the library', 'About 300 bookings a week now.', 'Jonah Lee', 'Computer Science, 3rd year', false, [9, 7, 5, 3]],
];

const DAY = 24 * 60 * 60 * 1000;
const NEWEST = Date.UTC(2026, 11, 18, 12, 30);

function build(collegeId: string, prefix: string, seeds: Seed[]): MockAchievement[] {
  return seeds.map(([category, title, detail, authorName, authorBranch, hasProof, c], i) => {
    // Newest first, about one post a day; each achieved a few days before it was posted.
    const created = NEWEST - i * 0.9 * DAY;
    const achieved = new Date(created - (i % 4) * DAY);
    return {
      id: `${prefix}${i + 1}`,
      collegeId,
      // The sample student is u1 (Priya Sharma), like the files mock.
      authorId: authorName === 'Priya Sharma' ? 'u1' : `${prefix}-author-${authorName}`,
      authorName,
      authorBranch,
      category,
      title,
      detail,
      achievedOn: achieved.toISOString().slice(0, 10),
      hasProof,
      createdAt: new Date(created).toISOString(),
      others: { LOVE: c[0], FIRE: c[1], STAR: c[2], CHEER: c[3] },
    };
  });
}

export const mockAchievements: MockAchievement[] = [
  ...build('c-nitm', 'a', DEMO),
  ...build('c-example', 'x', EXAMPLE),
];

// The signed-in student's reactions, as "achievementId|kind". A Set, so adding the
// same one twice changes nothing: the same rule as the Reaction table's composite key.
export const mockMyReactions = new Set<string>(['a2|FIRE', 'a5|LOVE']);
