// "Revise with AI": a summary, key points and 5 practice questions for a file.
// Real AI isn't connected yet, so this returns built-in sample text for the file's
// subject, marked sample: true so the screen says so. Later: POST /api/files/:id/revise,
// where the backend reads the file and asks the AI; only this file changes.
import type { FileItem } from '../types';

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export type RevisionPack = {
  sample: boolean; // true while it is built-in sample text, not made from the file
  summary: string;
  keyPoints: string[];
  questions: string[];
};

type Sample = Omit<RevisionPack, 'sample'>;

const SAMPLES: Record<string, Sample> = {
  DBMS: {
    summary:
      'Covers the relational model, SQL queries, normalization up to BCNF and indexing. Most marks go to writing SQL for a given schema and normalizing a relation step by step.',
    keyPoints: [
      'A candidate key is a minimal superkey; the primary key is the one chosen.',
      '3NF allows a dependency X → A when A is part of a key; BCNF does not.',
      'Joins combine rows on matching values; an outer join keeps rows with no match.',
      'B+ tree indexes keep keys sorted, so range queries stay fast.',
    ],
    questions: [
      'Define superkey, candidate key and primary key, with one example of each.',
      'Normalize R(A, B, C, D) with A → B and B → C to BCNF. Show each step.',
      'Write an SQL query for the students who scored above the class average.',
      'When is a relation in 3NF but not in BCNF? Give an example.',
      'Compare a B+ tree index with a hash index for range queries.',
    ],
  },
  'Operating Systems': {
    summary:
      'Covers processes, CPU scheduling, synchronization and deadlocks. Expect numerical scheduling problems and at least one question on the conditions for deadlock.',
    keyPoints: [
      'SJF gives the lowest average waiting time but needs the next burst length.',
      'Round Robin is fair; a very small time quantum adds context-switch overhead.',
      'Deadlock needs all four: mutual exclusion, hold and wait, no preemption, circular wait.',
      "The Banker's algorithm avoids deadlock by only granting safe requests.",
    ],
    questions: [
      'Draw the Gantt chart for FCFS, SJF and Round Robin (q = 2) for a given set of processes.',
      'List the four conditions for deadlock and how to break each one.',
      "Run the Banker's algorithm on a given state. Is it safe?",
      'What is the difference between a process and a thread?',
      'Explain the critical-section problem and the conditions a solution must meet.',
    ],
  },
  'Computer Networks': {
    summary:
      'Covers the layered model, TCP and UDP, flow and congestion control, and IP addressing. Subnetting and TCP windows carry the most marks.',
    keyPoints: [
      'Flow control protects the receiver (rwnd); congestion control protects the network (cwnd).',
      'TCP is reliable and ordered; UDP is faster with no guarantees.',
      'A /26 subnet has 64 addresses, 62 of them usable for hosts.',
      'Slow start doubles cwnd each round trip until the threshold.',
    ],
    questions: [
      'Explain the TCP three-way handshake with a diagram.',
      'Split 192.168.10.0/24 into 4 subnets. Give each range and broadcast address.',
      'Compare flow control and congestion control in TCP.',
      'Why would an application choose UDP over TCP? Give two examples.',
      'Describe slow start and congestion avoidance.',
    ],
  },
  'Data Structures': {
    summary:
      'Covers arrays, linked lists, stacks, queues, trees, graphs and sorting. Expect tracing questions: traversals, insertions and the steps of a sort.',
    keyPoints: [
      'BFS uses a queue and finds shortest paths in unweighted graphs; DFS uses a stack.',
      'A BST gives O(log n) search when balanced and O(n) when skewed.',
      'Quicksort averages O(n log n) and is O(n²) with bad pivots.',
      'A heap keeps the smallest (or largest) item at the root.',
    ],
    questions: [
      'Write the inorder, preorder and postorder traversals of a given tree.',
      'Trace BFS and DFS from vertex A on a given graph.',
      'Insert 50, 30, 70, 20, 40 into an empty BST and draw the result.',
      'Why is quicksort O(n²) in the worst case? How do you avoid it?',
      'Implement a queue using two stacks.',
    ],
  },
  Mathematics: {
    summary:
      'Covers matrices, linear independence, eigenvalues and systems of equations. Most questions are calculations with one proof.',
    keyPoints: [
      'Vectors are independent when the matrix they form has a non-zero determinant.',
      'Eigenvalues are the roots of det(A − λI) = 0.',
      'The rank tells you how many independent rows a matrix has.',
      'A system has a unique solution when the coefficient matrix is invertible.',
    ],
    questions: [
      'Are (1, 2, 3), (2, 4, 6) and (1, 0, 1) linearly independent? Show why.',
      'Find the eigenvalues and eigenvectors of a given 2 × 2 matrix.',
      'Find the rank of a given 3 × 3 matrix.',
      'Solve a given system of three equations by Gaussian elimination.',
      'Prove that the eigenvalues of a symmetric matrix are real.',
    ],
  },
};

function generic(file: Pick<FileItem, 'subject'>): Sample {
  return {
    summary: `An overview of the main topics in ${file.subject}, with the definitions and methods most often asked in exams.`,
    keyPoints: [
      'Learn the definitions word for word: they are easy marks.',
      'Practise the standard problem types until each takes under 10 minutes.',
      "Check which units the teacher said are in the syllabus.",
    ],
    questions: [
      `List and explain the key terms of ${file.subject}.`,
      'Solve one problem of each type from last year’s paper.',
      'Compare two methods from the course and say when each is better.',
      'Explain one topic as if teaching a first-year student.',
      'Write a one-page summary of the unit you find hardest.',
    ],
  };
}

export async function getRevisionPack(file: Pick<FileItem, 'id' | 'subject'>): Promise<RevisionPack> {
  await delay(1200);
  return { sample: true, ...(SAMPLES[file.subject] ?? generic(file)) };
}
