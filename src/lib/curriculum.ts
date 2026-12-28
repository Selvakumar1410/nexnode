import {
  AptitudeQuestion,
  CoreCsSnippet,
  GateEvaluationResult,
  GateQuestion,
  OnboardingConfig,
  PlannedDaySummary,
  RoadmapNodeData,
  WeaknessItem,
} from '@/types/nexnode';

interface TopicTemplate {
  title: string;
  subtitle: string;
  concepts: { title: string; summary: string; keyTakeaway: string }[];
  problems: {
    id: string;
    title: string;
    difficulty: 'Easy' | 'Medium' | 'Hard';
    prompt: string;
    hint: string;
  }[];
  gateKeywords: string[];
}

export const COMPANY_PRESETS: Record<
  string,
  {
    company: string;
    defaultRole: string;
    badge: string;
    focusSummary: string;
    tracks: TopicTemplate[];
  }
> = {
  Zoho: {
    company: 'Zoho',
    defaultRole: 'Software Developer',
    badge: 'Round 2 & 3 Coding + LLD',
    focusSummary:
      'C/Java pointers, zero-library string/array logic, matrix traversal, recursion, and clean OOP design.',
    tracks: [
      {
        title: 'Base Camp: Pointers, Memory & Complexity',
        subtitle: 'Stack vs Heap, Pass-by-Reference & Time Bounds',
        concepts: [
          {
            title: 'Memory Layout & Reference Semantics',
            summary:
              'Zoho Round 1/2 heavily tests pointer arithmetic, array decay, and reference vs value mutation.',
            keyTakeaway:
              'Trace stack frames manually before writing code; avoid hidden O(N²) string concatenations.',
          },
          {
            title: 'In-Place Array Manipulation',
            summary:
              'Solve array partitioning and rotation without allocating auxiliary arrays.',
            keyTakeaway: 'Use two-pointer swaps or reversal algorithm in O(1) space.',
          },
        ],
        problems: [
          {
            id: 'z1-p1',
            title: 'Alternate Sorting (Max-Min)',
            difficulty: 'Easy',
            prompt:
              'Rearrange a sorted array in-place or O(N) so elements alternate between largest, smallest, second largest, second smallest.',
            hint: 'Use two pointers (left, right) or encode two values in one index using modulo.',
          },
          {
            id: 'z1-p2',
            title: 'Remove Duplicates Without Extra Space',
            difficulty: 'Easy',
            prompt:
              'Given a sorted array, compact unique elements to the front and return the new length.',
            hint: 'Maintain a slow write pointer and fast scan pointer.',
          },
        ],
        gateKeywords: ['pointer', 'in-place', 'space', 'complexity', 'o(1)', 'o(n)', 'reference'],
      },
      {
        title: 'Arrays & Sliding Window',
        subtitle: 'Subarrays, Two-Pointer & Frequency Maps',
        concepts: [
          {
            title: 'Variable-Size Sliding Window',
            summary:
              'Expand right pointer to satisfy constraint, shrink left pointer to minimize/maximize window.',
            keyTakeaway: 'Each element enters and leaves the window at most once → O(N).',
          },
          {
            title: 'Prefix Sums & Hash Maps',
            summary:
              'Track cumulative sums to find target subarrays in linear time even with negative numbers.',
            keyTakeaway: 'If prefix[j] - prefix[i] == k, then subarray (i+1..j) sums to k.',
          },
        ],
        problems: [
          {
            id: 'z2-p1',
            title: 'Longest Substring Without Repeating Characters',
            difficulty: 'Medium',
            prompt:
              'Find the length of the longest substring with all distinct characters without using regex.',
            hint: 'Store last seen index of each char and jump left pointer safely.',
          },
          {
            id: 'z2-p2',
            title: 'Subarray With Given Sum',
            difficulty: 'Medium',
            prompt:
              'Return 1-based start and end indices of the first contiguous subarray summing to K.',
            hint: 'Sliding window for non-negative integers; HashMap for negatives.',
          },
        ],
        gateKeywords: ['window', 'pointer', 'o(n)', 'hash', 'prefix', 'duplicate', 'shrink'],
      },
      {
        title: 'Matrix Logic & Pattern Tracing',
        subtitle: 'Spiral Traversal, Rotation & Flood Fill',
        concepts: [
          {
            title: 'Boundary-Shrinking Matrix Traversal',
            summary:
              'Track top, bottom, left, right bounds cleanly to avoid off-by-one errors in Zoho machine coding.',
            keyTakeaway: 'Always check top <= bottom and left <= right before inner loops.',
          },
          {
            title: '90-Degree In-Place Rotation',
            summary: 'Transpose the matrix along the main diagonal, then reverse each row.',
            keyTakeaway: 'O(N²) time, O(1) extra space.',
          },
        ],
        problems: [
          {
            id: 'z3-p1',
            title: 'Spiral Matrix Print',
            difficulty: 'Medium',
            prompt: 'Print an M x N matrix in clockwise spiral order.',
            hint: 'Four directional passes with shrinking boundaries.',
          },
          {
            id: 'z3-p2',
            title: 'Word Search in 2D Grid',
            difficulty: 'Medium',
            prompt: 'Check if a word exists in a grid via adjacent horizontal/vertical cells.',
            hint: 'DFS with visited marker (temporarily mutate cell) and backtrack.',
          },
        ],
        gateKeywords: ['boundary', 'transpose', 'dfs', 'backtrack', 'visited', 'o(1)'],
      },
      {
        title: 'Strings Without Built-in Helpers',
        subtitle: 'Parsing, Anagrams & Custom Compression',
        concepts: [
          {
            title: 'Character Frequency Arrays',
            summary: 'Use int[256] or int[26] instead of heavy HashMaps for ASCII problems.',
            keyTakeaway: 'Constant space O(1) and cache-friendly.',
          },
          {
            title: 'Manual Tokenization & Lookahead',
            summary: 'Parse expressions like a3b12c without String.split or regex.',
            keyTakeaway: 'Accumulate multi-digit counts via count = count * 10 + (ch - "0").',
          },
        ],
        problems: [
          {
            id: 'z4-p1',
            title: 'Expand Run-Length String',
            difficulty: 'Medium',
            prompt: 'Convert "a1b10" into "abbbbbbbbbb" using character-by-character parsing.',
            hint: 'Watch out for multi-digit numbers after a letter.',
          },
          {
            id: 'z4-p2',
            title: 'Valid Palindrome Ignoring Symbols',
            difficulty: 'Easy',
            prompt: 'Verify palindrome using two pointers without creating a cleaned copy.',
            hint: 'Skip non-alphanumeric characters inline.',
          },
        ],
        gateKeywords: ['ascii', 'frequency', 'digit', 'pointer', 'parse', 'space'],
      },
      {
        title: 'Recursion & Backtracking',
        subtitle: 'Subsets, Permutations & N-Queens',
        concepts: [
          {
            title: 'Decision Tree & Base Cases',
            summary: 'Every backtracking problem is: choose → explore → un-choose.',
            keyTakeaway: 'Define the base case and state restoration before writing the loop.',
          },
        ],
        problems: [
          {
            id: 'z5-p1',
            title: 'Generate Balanced Parentheses',
            difficulty: 'Medium',
            prompt: 'Generate all valid combinations of N pairs of parentheses.',
            hint: 'Track openCount < N and closeCount < openCount.',
          },
        ],
        gateKeywords: ['base case', 'backtrack', 'state', 'recursion', 'stack', 'tree'],
      },
      {
        title: 'OOP & Zoho Low-Level Design (LLD)',
        subtitle: 'Call Taxi / Railway / Console App Architecture',
        concepts: [
          {
            title: 'Modular Entity Separation',
            summary:
              'Zoho Round 3 expects clean classes (Booking, Driver, Manager) with single responsibility.',
            keyTakeaway: 'Separate data models from service logic and CLI I/O.',
          },
        ],
        problems: [
          {
            id: 'z6-p1',
            title: 'Mini Call-Taxi Booking Engine',
            difficulty: 'Hard',
            prompt:
              'Design classes and allocation logic for nearest free taxi, breaking ties by lowest earnings.',
            hint: 'Use a Taxi entity list and filter by availability at pickup time.',
          },
        ],
        gateKeywords: ['encapsulation', 'class', 'responsibility', 'model', 'service', 'tie'],
      },
    ],
  },
  Amazon: {
    company: 'Amazon',
    defaultRole: 'SDE-1',
    badge: 'DSA + Leadership Principles',
    focusSummary:
      'High-bar DSA (Trees, Graphs, DP, Heaps), optimal Big-O tradeoffs, and Amazon Leadership Principles (STAR).',
    tracks: [
      {
        title: 'Base Camp: Arrays, Hashing & Complexity',
        subtitle: 'Optimal Time-Space Tradeoffs & LP: Ownership',
        concepts: [
          {
            title: 'Amortized O(1) Lookup Patterns',
            summary: 'Convert O(N²) nested scans into O(N) using hash sets/maps.',
            keyTakeaway: 'Always state both time and space complexity upfront.',
          },
          {
            title: 'LP Spotlight: Ownership & Bias for Action',
            summary: 'Prepare 1 STAR story showing when you fixed an issue outside your direct scope.',
            keyTakeaway: 'Quantify impact in Result (latency, hours saved, bugs prevented).',
          },
        ],
        problems: [
          {
            id: 'a1-p1',
            title: 'Two Sum & K-Diff Pairs',
            difficulty: 'Easy',
            prompt: 'Find unique pairs with difference K in O(N) time.',
            hint: 'Use a frequency map and handle K=0 edge case separately.',
          },
          {
            id: 'a1-p2',
            title: 'Product of Array Except Self',
            difficulty: 'Medium',
            prompt: 'Compute output[i] without division in O(N) time and O(1) extra space.',
            hint: 'Prefix pass left-to-right, then suffix accumulator right-to-left.',
          },
        ],
        gateKeywords: ['hash', 'o(n)', 'prefix', 'suffix', 'edge case', 'star', 'ownership'],
      },
      {
        title: 'Sliding Window & Monotonic Stack',
        subtitle: 'Next Greater Element & Window Maximums',
        concepts: [
          {
            title: 'Monotonic Stack Invariant',
            summary: 'Maintain strictly increasing or decreasing elements to answer range queries in O(N).',
            keyTakeaway: 'Each index is pushed and popped at most once.',
          },
        ],
        problems: [
          {
            id: 'a2-p1',
            title: 'Daily Temperatures / Next Greater',
            difficulty: 'Medium',
            prompt: 'For each day, find how many days until a warmer temperature.',
            hint: 'Store indices in a decreasing monotonic stack.',
          },
        ],
        gateKeywords: ['monotonic', 'stack', 'invariant', 'o(n)', 'pop', 'window'],
      },
      {
        title: 'Trees, BST & Lowest Common Ancestor',
        subtitle: 'DFS/BFS Traversals & Tree Invariants',
        concepts: [
          {
            title: 'Bottom-Up Recursion on Trees',
            summary: 'Return aggregated values (height, diameter, LCA) from left/right subtrees.',
            keyTakeaway: 'Distinguish global best update vs value returned to parent.',
          },
        ],
        problems: [
          {
            id: 'a3-p1',
            title: 'Lowest Common Ancestor of Binary Tree',
            difficulty: 'Medium',
            prompt: 'Find LCA of two nodes p and q in a general binary tree.',
            hint: 'If both left and right return non-null, current node is LCA.',
          },
        ],
        gateKeywords: ['dfs', 'bfs', 'lca', 'recursion', 'subtree', 'o(n)', 'null'],
      },
      {
        title: 'Graphs: BFS, Topological Sort & Shortest Path',
        subtitle: 'Course Schedule, Islands & Dijkstra',
        concepts: [
          {
            title: 'Kahn’s Algorithm (Topological Sort)',
            summary: 'Use in-degree array + queue to detect cycles in DAGs.',
            keyTakeaway: 'If processed count < V, a cycle exists.',
          },
        ],
        problems: [
          {
            id: 'a4-p1',
            title: 'Rotting Oranges (Multi-Source BFS)',
            difficulty: 'Medium',
            prompt: 'Find minimum minutes until all fresh oranges rot.',
            hint: 'Push all initially rotten oranges into the queue at minute 0.',
          },
        ],
        gateKeywords: ['bfs', 'queue', 'in-degree', 'cycle', 'dag', 'visited', 'o(v+e)'],
      },
      {
        title: 'Heaps & Top-K / Merge Patterns',
        subtitle: 'Priority Queues & Streaming Medians',
        concepts: [
          {
            title: 'Min-Heap of Size K',
            summary: 'Keep top K largest elements in O(N log K) without sorting all N items.',
            keyTakeaway: 'Pop when heap size exceeds K.',
          },
        ],
        problems: [
          {
            id: 'a5-p1',
            title: 'Merge K Sorted Lists',
            difficulty: 'Hard',
            prompt: 'Merge K sorted linked lists efficiently.',
            hint: 'Push head of each list into a min-heap.',
          },
        ],
        gateKeywords: ['heap', 'priority queue', 'log k', 'k', 'streaming'],
      },
      {
        title: 'Dynamic Programming & LP: Dive Deep',
        subtitle: '1D/2D DP, Memoization & Tabulation',
        concepts: [
          {
            title: 'State Transition & Overlapping Subproblems',
            summary: 'Identify state variables, recurrence relation, and base cases.',
            keyTakeaway: 'Start with top-down memoization, then optimize space bottom-up.',
          },
        ],
        problems: [
          {
            id: 'a6-p1',
            title: 'Coin Change (Minimum Coins)',
            difficulty: 'Medium',
            prompt: 'Find fewest coins needed to make target amount.',
            hint: 'dp[a] = min(dp[a], 1 + dp[a - coin]).',
          },
        ],
        gateKeywords: ['state', 'recurrence', 'memoization', 'tabulation', 'base case', 'overlapping'],
      },
    ],
  },
  'TCS / Infosys SP': {
    company: 'TCS / Infosys SP',
    defaultRole: 'Systems Engineer Specialist / DSE',
    badge: 'Coding + Core CS + Aptitude',
    focusSummary:
      'Number theory, greedy/sorting, arrays & strings, graphs basics, and DBMS/OS fundamentals.',
    tracks: [
      {
        title: 'Base Camp: Number Theory & Bitwise Logic',
        subtitle: 'Primes, GCD, Modular Arithmetic',
        concepts: [
          {
            title: 'Euclidean GCD & Sieve of Eratosthenes',
            summary: 'Fast prime generation O(N log log N) and GCD in O(log(min(a,b))).',
            keyTakeaway: 'Use modulo properties to prevent 64-bit integer overflow.',
          },
        ],
        problems: [
          {
            id: 't1-p1',
            title: 'Modular Exponentiation',
            difficulty: 'Medium',
            prompt: 'Compute (a^b) % mod in O(log b) time.',
            hint: 'Square base and halve exponent when even.',
          },
        ],
        gateKeywords: ['gcd', 'sieve', 'modulo', 'overflow', 'log', 'prime'],
      },
      {
        title: 'Greedy & Interval Scheduling',
        subtitle: 'Activity Selection & Sorting',
        concepts: [
          {
            title: 'Sort by End Time',
            summary: 'Pick the interval that finishes earliest to maximize remaining capacity.',
            keyTakeaway: 'Greedy choice property must be justified.',
          },
        ],
        problems: [
          {
            id: 't2-p1',
            title: 'Minimum Platforms Required',
            difficulty: 'Medium',
            prompt: 'Given train arrival/departure times, find minimum platforms needed.',
            hint: 'Sort arrivals and departures separately and use two pointers.',
          },
        ],
        gateKeywords: ['greedy', 'sort', 'interval', 'two pointers', 'o(n log n)'],
      },
      {
        title: 'SQL, Normalization & OS Fundamentals',
        subtitle: 'Joins, Indexing, Deadlocks & Threads',
        concepts: [
          {
            title: 'B-Tree Indexes & Query Plans',
            summary: 'Understand when an index speeds up WHERE/JOIN vs slows down writes.',
            keyTakeaway: 'Avoid wrapping indexed columns in functions in WHERE clauses.',
          },
        ],
        problems: [
          {
            id: 't3-p1',
            title: 'Second Highest Salary per Department',
            difficulty: 'Medium',
            prompt: 'Write an SQL query using DENSE_RANK() to get the 2nd highest salary.',
            hint: 'Partition by department_id, order by salary DESC.',
          },
        ],
        gateKeywords: ['index', 'join', 'dense_rank', 'acid', 'deadlock', 'normalization'],
      },
    ],
  },
  Startup: {
    company: 'Startup',
    defaultRole: 'Full-Stack Engineer',
    badge: 'Practical DSA + System & Frontend',
    focusSummary:
      'JS/TS internals, React performance, API & DB design, and practical DSA problem-solving.',
    tracks: [
      {
        title: 'Base Camp: JS/TS Event Loop & Async Patterns',
        subtitle: 'Microtasks, Closures & Race Conditions',
        concepts: [
          {
            title: 'Microtask Queue vs Macrotask Queue',
            summary: 'Promises (.then/await) drain completely before the next setTimeout callback.',
            keyTakeaway: 'Use AbortController to cancel stale async requests.',
          },
        ],
        problems: [
          {
            id: 's1-p1',
            title: 'Implement Debounce & Promise.allSettled',
            difficulty: 'Medium',
            prompt: 'Write a typed debounce utility and explain how it prevents API thrashing.',
            hint: 'Clear previous timer ID inside closure.',
          },
        ],
        gateKeywords: ['microtask', 'closure', 'promise', 'event loop', 'debounce', 'abort'],
      },
      {
        title: 'API Design, Caching & Database Indexing',
        subtitle: 'Rate Limiting, Pagination & N+1 Queries',
        concepts: [
          {
            title: 'Cursor vs Offset Pagination',
            summary: 'Cursor pagination avoids O(N) scan degradation and duplicate rows on live feeds.',
            keyTakeaway: 'Index the cursor column (e.g., created_at, id).',
          },
        ],
        problems: [
          {
            id: 's2-p1',
            title: 'Design a Token-Bucket Rate Limiter',
            difficulty: 'Medium',
            prompt: 'Explain how to enforce 100 req/min per user using Redis.',
            hint: 'Track tokens + lastRefillTimestamp atomically.',
          },
        ],
        gateKeywords: ['cursor', 'index', 'n+1', 'redis', 'rate limit', 'cache'],
      },
    ],
  },
};

function makeUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function formatDateLabel(startDate: Date, offsetDays: number): string {
  const d = new Date(startDate);
  d.setDate(d.getDate() + offsetDays);
  return d.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
}

function buildCustomTracks(config: OnboardingConfig): TopicTemplate[] {
  const company = config.targetCompany.trim() || 'Target Company';
  const role = config.targetRole.trim() || 'Software Engineer';
  const focus = config.focusNotes?.trim();
  const roleLower = role.toLowerCase();

  const isFrontend =
    roleLower.includes('front') ||
    roleLower.includes('react') ||
    roleLower.includes('ui');
  const isBackend =
    roleLower.includes('back') ||
    roleLower.includes('api') ||
    roleLower.includes('java') ||
    roleLower.includes('node');
  const isData =
    roleLower.includes('data') ||
    roleLower.includes('ml') ||
    roleLower.includes('analyst');

  const domainTrack: TopicTemplate = isFrontend
    ? {
        title: `${company} Frontend Architecture & React`,
        subtitle: 'Rendering, State Management & Web Performance',
        concepts: [
          {
            title: 'Virtual DOM, Reconciliation & Hooks',
            summary: `Core ${company} ${role} round focus: prevent unnecessary re-renders and avoid stale closures.`,
            keyTakeaway:
              'Profile renders first; use memo/callbacks intentionally and clean up effects.',
          },
        ],
        problems: [
          {
            id: 'cust-fe-1',
            title: 'Build Debounced Search with Race-Condition Guard',
            difficulty: 'Medium',
            prompt: `Implement a debounced async search hook for ${company} that cancels stale responses.`,
            hint: 'Use AbortController inside useEffect cleanup.',
          },
        ],
        gateKeywords: ['abort', 'closure', 'render', 'memo', 'cleanup', 'debounce'],
      }
    : isBackend
    ? {
        title: `${company} Backend APIs, Caching & Concurrency`,
        subtitle: 'Rate Limiting, DB Indexing & Fault Tolerance',
        concepts: [
          {
            title: 'Database Indexing & Query Optimization',
            summary: `High-impact ${company} ${role} topic: B-Tree vs composite indexes and eliminating N+1 queries.`,
            keyTakeaway:
              'Index selective filter/join columns and inspect EXPLAIN ANALYZE.',
          },
        ],
        problems: [
          {
            id: 'cust-be-1',
            title: 'Design Idempotent Payment / Order Endpoint',
            difficulty: 'Medium',
            prompt: `Prevent duplicate writes under retries for a ${company} backend service.`,
            hint: 'Use idempotency keys stored atomically with unique constraints.',
          },
        ],
        gateKeywords: ['index', 'idempotent', 'n+1', 'cache', 'atomic', 'transaction'],
      }
    : isData
    ? {
        title: `${company} SQL Analytics & Data Modeling`,
        subtitle: 'Window Functions, Joins & Pipeline Logic',
        concepts: [
          {
            title: 'Window Functions & Query Plans',
            summary: `Essential for ${company} ${role}: DENSE_RANK, LAG/LEAD, and partition framing.`,
            keyTakeaway:
              'Avoid correlated subqueries when a single window pass solves it in O(N log N).',
          },
        ],
        problems: [
          {
            id: 'cust-da-1',
            title: 'Top-N Retention Cohort Query',
            difficulty: 'Medium',
            prompt: `Write an SQL query to compute 7-day returning users for ${company}.`,
            hint: 'Use CTEs with DATE_TRUNC and self-join or MIN(date) OVER.',
          },
        ],
        gateKeywords: ['window', 'partition', 'cte', 'join', 'rank', 'index'],
      }
    : {
        title: `${company} Core System & LLD Round`,
        subtitle: `${role} Practical Architecture & Tradeoffs`,
        concepts: [
          {
            title: 'Clean Modular Design & Edge Cases',
            summary: `Tailored for ${company} (${role})${focus ? ` focusing on ${focus}` : ''}.`,
            keyTakeaway:
              'Separate domain entities from transport/storage layers and validate inputs early.',
          },
        ],
        problems: [
          {
            id: 'cust-lld-1',
            title: `${company} Mini Service Design`,
            difficulty: 'Medium',
            prompt: `Design clean classes/interfaces and core request flow for a ${company} feature.`,
            hint: 'Define clear invariants, error states, and O(1)/O(log N) lookups.',
          },
        ],
        gateKeywords: ['interface', 'edge', 'tradeoff', 'complexity', 'modular', 'scale'],
      };

  return [
    {
      title: `Base Camp: ${company} Pattern Foundations`,
      subtitle: focus ? `Tailored Focus: ${focus}` : `${role} DSA & Complexity`,
      concepts: [
        {
          title: 'Two-Pointer, Hashing & Big-O Discipline',
          summary: `Start your ${company} ${role} sprint by locking in O(N) array/hash patterns.`,
          keyTakeaway: 'State brute force in 20s, then optimize time and space.',
        },
      ],
      problems: [
        {
          id: 'cust-1',
          title: 'Subarray Sum & Frequency Map',
          difficulty: 'Medium',
          prompt: `Solve contiguous subarray target sum in O(N) time for ${company} Round 1.`,
          hint: 'Track prefix sums in a HashMap.',
        },
      ],
      gateKeywords: ['hash', 'prefix', 'o(n)', 'space', 'edge', 'complexity'],
    },
    domainTrack,
    ...COMPANY_PRESETS.Amazon.tracks.slice(1, 5),
  ];
}

const EXTENDED_TOPICS: TopicTemplate[] = [
  {
    title: 'Binary Search on Answer & Rotated Arrays',
    subtitle: 'Monotonic Predicates & Boundary Conditions',
    concepts: [
      {
        title: 'Search Space Reduction',
        summary: 'Use binary search whenever a feasibility check is monotonic (false...false, true...true).',
        keyTakeaway: 'Define lo, hi, and loop invariant (lo <= hi vs lo < hi) explicitly.',
      },
    ],
    problems: [
      {
        id: 'ext-bs-1',
        title: 'Koko Eating Bananas / Capacity to Ship',
        difficulty: 'Medium',
        prompt: 'Find the minimum valid capacity in O(N log M) using a feasibility helper.',
        hint: 'Binary search on the answer range, not array indices.',
      },
    ],
    gateKeywords: ['monotonic', 'o(log n)', 'boundary', 'mid', 'invariant'],
  },
  {
    title: 'Linked Lists & Fast-Slow Pointers',
    subtitle: 'Cycle Detection, Reversal & LRU Mechanics',
    concepts: [
      {
        title: 'In-Place Pointer Rewiring',
        summary: 'Track prev, curr, next carefully without losing list head references.',
        keyTakeaway: 'Use a dummy head node to simplify edge cases on head deletion/merge.',
      },
    ],
    problems: [
      {
        id: 'ext-ll-1',
        title: 'LRU Cache (HashMap + Doubly Linked List)',
        difficulty: 'Medium',
        prompt: 'Support O(1) get and O(1) put with capacity eviction.',
        hint: 'Map keys to DLL nodes; move accessed node to head.',
      },
    ],
    gateKeywords: ['dummy', 'o(1)', 'doubly', 'pointer', 'cycle'],
  },
  {
    title: 'Tries & Prefix Matching',
    subtitle: 'Autocomplete, Word Dictionary & Bit Tries',
    concepts: [
      {
        title: 'Prefix Tree Memory vs Speed',
        summary: 'Lookup words in O(L) time independent of dictionary size.',
        keyTakeaway: 'Store children in fixed array[26] or compact map.',
      },
    ],
    problems: [
      {
        id: 'ext-trie-1',
        title: 'Implement Search Autocomplete System',
        difficulty: 'Medium',
        prompt: 'Insert words and return top prefix matches efficiently.',
        hint: 'Mark terminal nodes with isEnd and optional frequency.',
      },
    ],
    gateKeywords: ['prefix', 'o(l)', 'trie', 'node', 'terminal'],
  },
  {
    title: 'Greedy Intervals & Sweep Line',
    subtitle: 'Merging, Scheduling & Resource Allocation',
    concepts: [
      {
        title: 'Sorting by Start vs End Time',
        summary: 'Merge intervals by sorting on start; maximize non-overlapping intervals by sorting on end.',
        keyTakeaway: 'Draw a timeline on paper for 2 overlapping cases before coding.',
      },
    ],
    problems: [
      {
        id: 'ext-int-1',
        title: 'Merge Overlapping Intervals & Meeting Rooms II',
        difficulty: 'Medium',
        prompt: 'Compute minimum meeting rooms required for overlapping schedules.',
        hint: 'Sort by start time and track active end times in a min-heap.',
      },
    ],
    gateKeywords: ['sort', 'overlap', 'interval', 'heap', 'greedy'],
  },
  {
    title: 'Union-Find (DSU) & Connected Components',
    subtitle: 'Path Compression & Rank Optimization',
    concepts: [
      {
        title: 'Amortized α(N) Connectivity',
        summary: 'Track dynamic connected components and detect cycles in undirected graphs.',
        keyTakeaway: 'Always combine path compression with union by rank/size.',
      },
    ],
    problems: [
      {
        id: 'ext-dsu-1',
        title: 'Accounts Merge / Number of Provinces',
        difficulty: 'Medium',
        prompt: 'Group connected entities in near-linear time using Disjoint Set Union.',
        hint: 'Union indices sharing an email or edge.',
      },
    ],
    gateKeywords: ['parent', 'rank', 'compression', 'component', 'cycle'],
  },
  {
    title: '2D Dynamic Programming & Knapsack',
    subtitle: 'Grid Paths, LCS & Edit Distance',
    concepts: [
      {
        title: '2D State Transitions & Space Compression',
        summary: 'Reduce O(N*M) table space to O(M) rolling 1D array when row i only depends on row i-1.',
        keyTakeaway: 'Verify base row and base column initialization first.',
      },
    ],
    problems: [
      {
        id: 'ext-dp2-1',
        title: 'Longest Common Subsequence / Edit Distance',
        difficulty: 'Medium',
        prompt: 'Compute minimum edit operations between two strings.',
        hint: 'Compare s1[i] == s2[j] vs min(insert, delete, replace).',
      },
    ],
    gateKeywords: ['state', 'transition', 'dp', 'subproblem', 'space'],
  },
  {
    title: 'System Design: Caching, Sharding & Queues',
    subtitle: 'Scalability, Bottlenecks & Consistency Tradeoffs',
    concepts: [
      {
        title: 'Read-Heavy vs Write-Heavy Architectures',
        summary: 'Use CDN + Redis write-through/aside for reads; message queues + partitioned writes for spikes.',
        keyTakeaway: 'Always state QPS assumptions, cache invalidation strategy, and failure modes.',
      },
    ],
    problems: [
      {
        id: 'ext-sd-1',
        title: 'Design a Rate-Limited URL Shortener / Notification Service',
        difficulty: 'Hard',
        prompt: 'Walk through API endpoints, DB schema, caching layer, and horizontal scaling.',
        hint: 'Separate hot read path from async analytics/writes.',
      },
    ],
    gateKeywords: ['cache', 'queue', 'partition', 'latency', 'consistency', 'qps'],
  },
  {
    title: 'SQL Queries, Indexing & Transactions',
    subtitle: 'Window Functions, Composite Indexes & ACID',
    concepts: [
      {
        title: 'Composite Index Column Ordering',
        summary: 'Put equality columns first and range columns last in B-Tree composite indexes.',
        keyTakeaway: 'Check EXPLAIN plans to confirm index scan instead of sequential scan.',
      },
    ],
    problems: [
      {
        id: 'ext-sql-1',
        title: 'Top-3 Earners per Dept + Slow Query Diagnosis',
        difficulty: 'Medium',
        prompt: 'Write a DENSE_RANK() query and explain how to index a 10M-row orders table.',
        hint: 'Index (user_id, created_at DESC) for recent user order lookups.',
      },
    ],
    gateKeywords: ['index', 'acid', 'explain', 'rank', 'isolation', 'join'],
  },
  {
    title: 'Concurrency, OS & Networking Essentials',
    subtitle: 'Threads, Deadlocks, HTTP/2 & TLS',
    concepts: [
      {
        title: 'Deadlock Conditions & Lock Ordering',
        summary: 'Break circular wait by acquiring locks in a consistent global order.',
        keyTakeaway: 'Know thread pools, async I/O event loops, and TCP handshake/TLS basics.',
      },
    ],
    problems: [
      {
        id: 'ext-os-1',
        title: 'Trace Deadlock Fix & Async Request Lifecycle',
        difficulty: 'Medium',
        prompt: 'Explain what happens from DNS lookup to HTTP response and how to avoid race conditions.',
        hint: 'Cover DNS → TCP → TLS → Load Balancer → App → DB pool.',
      },
    ],
    gateKeywords: ['deadlock', 'mutex', 'tcp', 'tls', 'event loop', 'race'],
  },
  {
    title: 'Behavioral & Project Deep-Dive (STAR)',
    subtitle: 'Architecture Defense, Ownership & Tradeoffs',
    concepts: [
      {
        title: 'Structured STAR Storytelling',
        summary: 'Frame Situation (15%), Task (15%), Action (50% — your exact decisions), Result (20% — metrics).',
        keyTakeaway: 'Prepare 2 deep project stories: one toughest bug/outage, one scale/design tradeoff.',
      },
    ],
    problems: [
      {
        id: 'ext-beh-1',
        title: '90-Second Project Architecture Pitch',
        difficulty: 'Easy',
        prompt: 'Explain your best project’s architecture, one bottleneck you solved, and what you would redesign.',
        hint: 'Quantify latency, throughput, or reliability gains.',
      },
    ],
    gateKeywords: ['star', 'metric', 'tradeoff', 'ownership', 'bottleneck'],
  },
];

function buildOrderedCurriculum(config: OnboardingConfig): TopicTemplate[] {
  const company = config.targetCompany.trim() || 'Target Company';
  const role = config.targetRole.trim() || 'Software Engineer';
  const focus = config.focusNotes?.trim() || '';
  const combined = `${role} ${focus}`.toLowerCase();

  const matchedPresetKey = Object.keys(COMPANY_PRESETS).find(
    (k) => k.toLowerCase() === company.toLowerCase()
  );

  const baseTracks: TopicTemplate[] = matchedPresetKey
    ? [...COMPANY_PRESETS[matchedPresetKey].tracks]
    : [...buildCustomTracks(config)];

  // Combine with extended non-repeating topics and prioritize user's focus keywords
  const pool: TopicTemplate[] = [...baseTracks];
  const seenTitles = new Set(pool.map((t) => t.title.toLowerCase()));

  for (const t of [...EXTENDED_TOPICS, ...COMPANY_PRESETS.Startup.tracks, ...COMPANY_PRESETS.Amazon.tracks, ...COMPANY_PRESETS.Zoho.tracks]) {
    const titleLower = t.title.toLowerCase();
    // Skip company-specific intros/leadership tracks when mixing overflow for a custom company
    if (
      !matchedPresetKey &&
      (titleLower.startsWith('base camp') || titleLower.includes('& lp'))
    ) {
      continue;
    }
    if (!seenTitles.has(titleLower)) {
      seenTitles.add(titleLower);
      pool.push(t);
    }
  }

  // Boost topics matching focus keywords (e.g. react, sql, system design, graph, dp)
  const keywords = combined.split(/[\s,+/]+/).filter((w) => w.length >= 2);
  if (keywords.length > 0 && !matchedPresetKey) {
    const first = pool[0];
    const rest = pool.slice(1).sort((a, b) => {
      const aText = `${a.title} ${a.subtitle}`.toLowerCase();
      const bText = `${b.title} ${b.subtitle}`.toLowerCase();
      const aScore = keywords.filter((kw) => aText.includes(kw)).length;
      const bScore = keywords.filter((kw) => bText.includes(kw)).length;
      return bScore - aScore;
    });
    return [first, ...rest];
  }

  return pool;
}

export function generatePlannedDays(config: OnboardingConfig): PlannedDaySummary[] {
  const pool = buildOrderedCurriculum(config);
  const totalDays = Math.max(7, Math.min(45, config.totalDays || 21));
  const company = config.targetCompany.trim() || 'Target Company';
  const role = config.targetRole.trim() || 'Software Engineer';

  const days: PlannedDaySummary[] = [];
  let poolCursor = 0;

  for (let i = 1; i <= totalDays; i++) {
    const isFinalNode = i === totalDays;
    const isBossNode = isFinalNode || i % 7 === 0;

    if (isFinalNode) {
      days.push({
        dayNumber: i,
        title: `Interview Day: ${company}`,
        subtitle: `${role} Final Simulation`,
        isBossNode: true,
        isFinalNode: true,
        concepts: [
          {
            title: 'Full-Loop Simulation & Readiness',
            summary: `Final readiness check tailored for ${company} (${role}).`,
            keyTakeaway: 'Think aloud, clarify constraints first, and test edge cases before coding.',
          },
        ],
        problems: [
          {
            title: `${company} Mock Technical Round`,
            difficulty: 'Hard',
            prompt: 'Walk through an optimal solution, complexity proof, and edge-case defense.',
            hint: 'State brute force in 30s, then optimize.',
          },
        ],
      });
    } else if (isBossNode) {
      const weekNum = Math.round(i / 7);
      const weekTopics = days
        .slice(Math.max(0, days.length - 6))
        .map((d) => d.title.split(':')[0].trim())
        .slice(0, 3)
        .join(', ');
      days.push({
        dayNumber: i,
        title: `Milestone Mock: Week ${weekNum} Review`,
        subtitle: weekTopics
          ? `Cumulative Check: ${weekTopics}`
          : 'Cumulative Gate + Weakness Audit',
        isBossNode: true,
        concepts: [
          {
            title: `Week ${weekNum} Synthesis`,
            summary: `Combines Days ${Math.max(1, i - 6)}–${i - 1} (${weekTopics || 'core patterns'}) plus any flagged weak concepts.`,
            keyTakeaway: 'Practice switching cleanly between patterns under timed conditions.',
          },
        ],
        problems: [
          {
            title: `Week ${weekNum} Timed Mock Challenge`,
            difficulty: 'Hard',
            prompt: `Solve a multi-concept ${company} problem combining this week's patterns.`,
            hint: 'Identify constraints and target Big-O before coding.',
          },
        ],
      });
    } else {
      const track = pool[poolCursor % pool.length];
      const cycle = Math.floor(poolCursor / pool.length);
      poolCursor += 1;

      days.push({
        dayNumber: i,
        title: cycle > 0 ? `${track.title} — Practice Sprint` : track.title,
        subtitle: track.subtitle,
        isBossNode: false,
        concepts: track.concepts,
        problems: track.problems.map((p) => ({
          title: p.title,
          difficulty: p.difficulty,
          prompt: p.prompt,
          hint: p.hint,
        })),
      });
    }
  }

  return days;
}

const APTITUDE_BANK: Omit<AptitudeQuestion, 'id'>[] = [
  {
    topic: 'Time & Work',
    question:
      'A can finish a coding module in 12 days and B in 18 days. If they pair-program together for 4 days, what fraction of the module remains?',
    options: ['1/9', '4/9', '5/9', '2/3'],
    correctIndex: 1,
    explanation:
      'Combined rate = 1/12 + 1/18 = 5/36 per day. In 4 days they complete 20/36 = 5/9. Remaining = 1 - 5/9 = 4/9.',
  },
  {
    topic: 'Permutations & Probability',
    question:
      'Two fair dice are thrown. What is the probability that the sum is at least 10?',
    options: ['1/6', '1/12', '1/4', '5/36'],
    correctIndex: 0,
    explanation:
      'Favorable pairs with sum >= 10: (4,6),(5,5),(6,4),(5,6),(6,5),(6,6) = 6 out of 36 outcomes = 1/6.',
  },
  {
    topic: 'Percentages & Ratios',
    question:
      'Server latency drops by 20% after caching, and then rises by 25% under peak traffic. What is the net change in latency?',
    options: ['+5%', '0% (No change)', '-5%', '+2.5%'],
    correctIndex: 1,
    explanation:
      'Start = 100. After -20% -> 80. After +25% of 80 (+20) -> 100. Net change = 0%.',
  },
  {
    topic: 'Number Series & Logic',
    question:
      'Find the next number in the sequence: 3, 7, 15, 31, 63, ?',
    options: ['95', '125', '127', '129'],
    correctIndex: 2,
    explanation:
      'Each term is 2 * prev + 1 (or 2^n - 1: 4-1, 8-1, 16-1, 32-1, 64-1, 128-1 = 127).',
  },
  {
    topic: 'Speed, Time & Distance',
    question:
      'A train 150m long crosses a 250m bridge in 20 seconds. What is its speed in km/h?',
    options: ['54 km/h', '60 km/h', '72 km/h', '80 km/h'],
    correctIndex: 2,
    explanation:
      'Total distance = 150 + 250 = 400m. Speed = 400/20 = 20 m/s. Convert to km/h: 20 * 18/5 = 72 km/h.',
  },
  {
    topic: 'Logical Deduction',
    question:
      'All APIs are endpoints. Some endpoints are cached. Which conclusion definitely follows?',
    options: [
      'All APIs are cached',
      'Some APIs are cached',
      'All cached items are endpoints',
      'None of the above definitely follows',
    ],
    correctIndex: 3,
    explanation:
      'Since "some endpoints are cached" does not specify overlap with APIs or whether other non-endpoint items are cached, none of A–C necessarily follows.',
  },
];

const CORE_CS_BANK: CoreCsSnippet[] = [
  {
    topic: 'DBMS • ACID & Indexing',
    summary:
      'B-Tree indexes keep keys sorted for O(log N) range & equality lookups; ACID ensures Atomicity, Consistency, Isolation, and Durability across concurrent transactions.',
    interviewQuestion:
      'Why does adding too many indexes on a write-heavy table slow down inserts?',
    answerKey:
      'Every INSERT/UPDATE/DELETE must also update each secondary B-Tree index, increasing write amplification and lock contention.',
  },
  {
    topic: 'OS • Processes vs Threads & Deadlocks',
    summary:
      'Processes have isolated virtual memory; threads share heap/code within a process and switch faster. Deadlocks require Mutual Exclusion, Hold & Wait, No Preemption, and Circular Wait.',
    interviewQuestion:
      'What is the simplest way to prevent circular-wait deadlocks in backend services?',
    answerKey:
      'Enforce a strict global ordering on lock acquisition (always acquire Lock A before Lock B).',
  },
  {
    topic: 'OOPs • SOLID & Polymorphism',
    summary:
      'Compile-time polymorphism (overloading) resolves at compilation; runtime polymorphism (overriding via vtable/dynamic dispatch) resolves based on the actual object instance.',
    interviewQuestion:
      'How does Dependency Inversion (D in SOLID) make unit testing easier?',
    answerKey:
      'High-level business services depend on abstractions/interfaces rather than concrete DB/API clients, letting tests inject lightweight mocks.',
  },
  {
    topic: 'Networking • HTTP, TCP & DNS',
    summary:
      'DNS resolves domain to IP, TCP completes a 3-way handshake (SYN, SYN-ACK, ACK), TLS negotiates encryption, and HTTP/2 multiplexes streams over one connection.',
    interviewQuestion:
      'Why do REST APIs over HTTPS still use connection pooling / keep-alive?',
    answerKey:
      'Reusing warm TCP+TLS connections avoids paying the multi-RTT handshake overhead on every request.',
  },
];

export function buildDayAptitude(dayNumber: number): AptitudeQuestion[] {
  const q1 = APTITUDE_BANK[(dayNumber - 1) % APTITUDE_BANK.length];
  const q2 = APTITUDE_BANK[(dayNumber + 2) % APTITUDE_BANK.length];
  return [
    { ...q1, id: `apt-${dayNumber}-1` },
    { ...q2, id: `apt-${dayNumber}-2` },
  ];
}

export function buildDayCoreCs(dayNumber: number): CoreCsSnippet {
  return CORE_CS_BANK[(dayNumber - 1) % CORE_CS_BANK.length];
}

export function generateRoadmapNodes(config: OnboardingConfig): RoadmapNodeData[] {
  const planned =
    config.customDays && config.customDays.length > 0
      ? config.customDays
      : config.aiPlan?.dailyPlan && config.aiPlan.dailyPlan.length > 0
      ? config.aiPlan.dailyPlan
      : generatePlannedDays(config);

  const fallbackDays = generatePlannedDays(config);
  const start = new Date();

  return planned.map((day, idx) => {
    const num = day.dayNumber || idx + 1;
    const fb = fallbackDays[idx] || fallbackDays[fallbackDays.length - 1];
    const isFinalNode = Boolean(day.isFinalNode ?? num === planned.length);
    const isBossNode = Boolean(day.isBossNode ?? (isFinalNode || num % 7 === 0));

    const concepts =
      day.concepts && day.concepts.length > 0
        ? day.concepts
        : fb.concepts || [];
    const rawProblems =
      day.problems && day.problems.length > 0
        ? day.problems
        : fb.problems || [];

    return {
      id: makeUuid(),
      nodeNumber: num,
      title: day.title || fb.title,
      subtitle: day.subtitle || fb.subtitle,
      status: idx === 0 ? 'active' : 'locked',
      isBossNode,
      isFinalNode,
      estimatedMins: config.dailyDurationMins,
      scheduledDateLabel: formatDateLabel(start, idx),
      concepts,
      aptitude: buildDayAptitude(num),
      coreCs: buildDayCoreCs(num),
      problems: rawProblems.map((p, pIdx) => ({
        id: `d${num}-p${pIdx + 1}-${makeUuid().slice(0, 6)}`,
        title: p.title,
        difficulty: p.difficulty || 'Medium',
        prompt: p.prompt,
        hint: p.hint || '',
        completed: false,
      })),
    };
  });
}

export function generateGateQuestions(
  node: RoadmapNodeData,
  weaknesses: WeaknessItem[],
  company: string
): GateQuestion[] {
  const unmastered = weaknesses.filter((w) => !w.mastered);
  const weakInject = unmastered[0];

  const baseQuestions: GateQuestion[] = [
    {
      id: 'q1',
      type: 'conceptual',
      label: 'Conceptual Clarity',
      prompt: `Explain the core invariant or mechanism behind "${node.title}" and when a naive brute-force approach breaks down.`,
      expectedKeywords: ['time', 'space', 'o(', 'complexity', 'invariant', 'pointer', 'memory'],
    },
    {
      id: 'q2',
      type: 'code_logic',
      label: 'Code / Logic Walkthrough',
      prompt: `Write pseudocode or explain step-by-step how you would solve "${
        node.problems[0]?.title || node.title
      }" for a ${company} interviewer, including one critical edge case.`,
      expectedKeywords: ['edge', 'null', 'empty', 'return', 'loop', 'if', 'o('],
    },
    {
      id: 'q3',
      type: 'followup',
      label: 'Anti-Cheat Follow-Up ("Why?")',
      prompt:
        'Why did you choose this specific data structure or approach over an alternative? What breaks if input size scales 100x?',
      expectedKeywords: ['because', 'tradeoff', 'memory', 'scale', 'faster', 'space', 'avoid'],
    },
  ];

  if (weakInject) {
    baseQuestions[2] = {
      id: 'q3-rep',
      type: 'scenario',
      label: `Spaced Repetition: ${weakInject.topicTag}`,
      prompt: `Earlier you missed "${weakInject.topicTag}". Briefly explain how you avoid that mistake in today's problem context.`,
      expectedKeywords: ['check', 'avoid', 'bound', 'edge', 'complexity', 'verify'],
      isWeaknessRepetition: true,
    };
  }

  return baseQuestions;
}

export function evaluateGateLocally(
  node: RoadmapNodeData,
  questions: GateQuestion[],
  answers: Record<string, string>,
  company: string
): GateEvaluationResult {
  let totalScore = 0;
  const weakConcepts: string[] = [];

  questions.forEach((q, idx) => {
    const raw = (answers[q.id] || '').trim();
    const lower = raw.toLowerCase();
    const wordCount = raw.split(/\s+/).filter(Boolean).length;

    let qScore = 0;
    if (wordCount >= 18) qScore += 45;
    else if (wordCount >= 10) qScore += 30;
    else if (wordCount >= 4) qScore += 15;

    const matchedKeywords = q.expectedKeywords.filter((kw) => lower.includes(kw));
    qScore += Math.min(55, matchedKeywords.length * 20);

    if (qScore < 65) {
      weakConcepts.push(
        idx === 0
          ? `${node.title} — Core Complexity & Invariant`
          : idx === 1
          ? `Edge-Case Handling in ${node.problems[0]?.title || node.title}`
          : q.isWeaknessRepetition
          ? q.label.replace('Spaced Repetition: ', '')
          : 'Approach Tradeoff Justification'
      );
    }

    totalScore += Math.min(100, qScore);
  });

  const score = Math.round(totalScore / questions.length);
  const passed = score >= 70;

  if (passed) {
    return {
      passed: true,
      score,
      weak_concepts: weakConcepts,
      mentor_message: `Solid execution (${score}/100). Your reasoning meets ${company}'s bar—Gate ${String(
        node.nodeNumber
      ).padStart(2, '0')} is cleared and the next node is now unlocked.`,
      source: 'local_rubric',
    };
  }

  return {
    passed: false,
    score,
    weak_concepts:
      weakConcepts.length > 0 ? weakConcepts : [`${node.title} — Depth & Edge Cases`],
    mentor_message: `Gate locked (${score}/100). Your answers need sharper complexity analysis and concrete edge-case reasoning before advancing. Review the 5-minute note below and retry.`,
    micro_revision_note: `Quick Revision for ${node.title}: State (1) exact time & space Big-O, (2) empty/single-element/duplicate edge cases, and (3) why your chosen data structure beats brute force.`,
    source: 'local_rubric',
  };
}

export function freezeActiveNodeAndRecalculate(
  nodes: RoadmapNodeData[]
): RoadmapNodeData[] {
  const activeIdx = nodes.findIndex((n) => n.status === 'active');
  if (activeIdx === -1) return nodes;

  const activeNode = nodes[activeIdx];
  const nextLocked = nodes[activeIdx + 1];

  const compressedTopics = [
    activeNode.title,
    ...(nextLocked ? [nextLocked.title] : []),
  ];

  return nodes.map((node, idx) => {
    if (idx === activeIdx) {
      return {
        ...node,
        status: 'frozen',
        recoveryChallenge: {
          title: `20-Min Recovery: ${activeNode.title}`,
          durationMins: 20,
          compressedTopics,
          taskPrompt:
            'Complete this condensed high-yield sprint to shatter the ice and keep your interview deadline intact.',
        },
      };
    }
    return node;
  });
}

