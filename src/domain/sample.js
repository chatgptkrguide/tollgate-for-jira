// Sample data for "Add sample SOW and requests" in project settings.
// Generated from demo/sow-brightline.html and demo/requests.json; test/sample.test.js keeps them in sync.
export const SAMPLE_SOW_TITLE = "SOW - Brightline Academy (Tollgate sample)";
export const SAMPLE_SOW_STORAGE = "<h1>Statement of Work: Brightline Academy website and video lessons</h1>\n<p>Client: Brightline Academy (fictional). Supplier: Chatkoga Studio. Signed on 2026-11-02. Launch on 2026-12-01.</p>\n<h2>1. Website</h2>\n<p>1.1 We design and build five pages: Home, About, Classes, Teachers and Contact.</p>\n<p>1.2 The site works on phones, tablets and desktop browsers released in the last two years.</p>\n<p>1.3 The client can edit text on these five pages through the content editor; training is one 60-minute call.</p>\n<h2>2. Support after launch</h2>\n<p>2.1 For 30 days after launch, fixes to the design and features described in this SOW are free of charge.</p>\n<p>2.2 Fixes are things that do not work as described here, or look broken. Changes to how something should work are not fixes.</p>\n<h2>3. Classes</h2>\n<p>3.1 Winter class pages for the four classes listed in Appendix A, each with a timetable and a sign-up button.</p>\n<p>3.2 The sign-up button opens the class form; form answers are emailed to the academy office.</p>\n<h2>4. Video lessons</h2>\n<p>4.1 Paid video lessons are sold one by one; a buyer pays once and keeps access for 12 months.</p>\n<p>4.2 Buyers open their lessons with a one-time code sent to the email they paid with. There are no member accounts and no social login.</p>\n<p>4.3 Lesson videos are watermarked with the buyer's email.</p>\n<h2>5. Content</h2>\n<p>5.1 The client supplies all text, photos and videos; we place and resize them.</p>\n<p>5.2 Replacing a supplied photo or text block with a new one from the client is part of placing content.</p>\n<h2>6. Not included</h2>\n<p>6.1 New pages not listed above, new features, member accounts or social login, and subscriptions are not included.</p>\n<p>6.2 Marketing, advertising, search ranking work and copywriting are not included.</p>\n<h2>7. Price and changes</h2>\n<p>7.1 Work outside this SOW is billed at 60 USD per hour, in half-hour steps, after the client approves a written change request.</p>\n<h2>Appendix A: Winter classes</h2>\n<ul><li><p>A.1 Grade 9 Math I (Mon/Wed)</p></li><li><p>A.2 Grade 10 Math I (Tue/Thu)</p></li><li><p>A.3 Grade 11 Calculus (Mon/Wed)</p></li><li><p>A.4 Grade 12 Exam Prep (Sat)</p></li></ul>\n";
export const SAMPLE_REQUESTS = [
  {
    "summary": "Add a second winter class page for Grade 10 Math II",
    "description": "Hi! We are opening one more winter class (Math II, Tue/Thu, 12 sessions). Can you add a page for it like the other classes, with the timetable and the sign-up button? We need it live by Friday."
  },
  {
    "summary": "Table on the About page is misaligned on phones",
    "description": "The table with our results on the About page goes off the screen on my phone and the columns don't line up. Can you fix it?"
  },
  {
    "summary": "Replace Ms. Park's photo on the Teachers page",
    "description": "Ms. Park sent a new profile photo (attached to the email). Please replace the old one on the Teachers page."
  },
  {
    "summary": "Let students log in with Kakao",
    "description": "Parents keep asking for a Kakao login so students don't have to type codes. Can we add Kakao login for the video lessons?"
  },
  {
    "summary": "Sell video lessons as a monthly subscription",
    "description": "We'd like to offer all lessons for a monthly fee as well, maybe 29,000 won per month, cancel anytime."
  },
  {
    "summary": "Make the homepage look more premium",
    "description": "The homepage feels a bit plain compared to other academies. Could you make it look more premium?"
  }
];
export const SAMPLE_RATE = { hourlyRate: 60, currency: "USD", incrementHours: 0.5 };
