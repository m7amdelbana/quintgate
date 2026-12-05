// The voice-over for the feature-story video, one line per beat.
// Each line belongs to a scene in story.html; the scene starts a moment before
// its first line, so the picture leads the voice. Change the words here and
// re-render: timing, captions and the mix follow the new recording.
// Every claim matches the speed-test run's archived board.

export const LINES = [
  { scene: 'open', text: 'Every great feature starts the same way. A request, and a design.' },
  { scene: 'challenge', text: 'The hard part is building exactly that. No more, no less, and without breaking what already works.' },
  { scene: 'team', text: 'Quintgate gives your agent five expert reviewers, and a live board you can watch.' },
  { scene: 'questions', text: 'First, it asks. Four questions, each with a recommended answer.' },
  { scene: 'plan', text: 'Then it plans. Every task traces back to what you asked for.' },
  { scene: 'plan', text: 'The plan went through three rounds of review, and nineteen findings, before you said yes.' },
  { scene: 'build', text: 'Ada builds one task at a time, on its own branch, with one commit each.' },
  { scene: 'catch', text: 'The tests passed. But in a real browser, she caught a stalled upload that no test could see.' },
  { scene: 'gates', text: 'Fixed before review. Then Elias, Viktor, Grace and Nora each approved it.' },
  { scene: 'security', text: 'Viktor found that a malformed address could crash the local server. Fixed, with a test.' },
  { scene: 'pixels', text: 'Mike held every screen to your design, and sent the dial and the button back until they matched.' },
  { scene: 'change', text: 'When you asked to remove the avatar, it went into the brief, the plan and the task, then back through the gates.' },
  { scene: 'nothing', text: 'Nothing more. Nothing less. Nothing broken.', pauseAfter: 0.5 },
  { scene: 'archive', text: 'Four tasks, eight commits, forty reviews. Then you signed off, and it was all saved in your repo.' },
  { scene: 'end', text: 'Quintgate. Build the feature you asked for.', pauseAfter: 2.4 },
];

// Pauses (seconds): before the first line, between lines, and when the scene changes.
export const TIMING = { intro: 1.3, gap: 0.4, sceneGap: 0.5, lead: 0.45 };
