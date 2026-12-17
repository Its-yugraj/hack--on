-- ============================================================================
-- IT INFINITUM 2027 - INITIAL SEED DATA (V2)
-- Seeds Admin Roles and default IT INFINITUM 2027 Hackathon Edition + CMS
-- ============================================================================

INSERT INTO admin_roles (role_key, display_name, description, permissions_json) VALUES
('SUPER_ADMIN', 'Super Admin', 'Full access to all events, CMS, payments, registrations, roles, and system settings', '["*"]'),
('REGISTRATION_MANAGER', 'Registration Manager', 'Manage teams, participants, check-in, exports, and registration status', '["REGISTRATIONS_READ","REGISTRATIONS_WRITE","CHECKIN","EXPORTS"]'),
('FINANCE_MANAGER', 'Finance Manager', 'View and verify payments, webhooks, receipts, and revenue exports', '["PAYMENTS_READ","PAYMENTS_VERIFY","EXPORTS","ANALYTICS_READ"]'),
('EVENT_COORDINATOR', 'Event Coordinator', 'Manage CMS content, timeline, tracks, problem statements, announcements, QR check-in, leaderboard', '["CMS_READ","CMS_WRITE","CMS_PUBLISH","CHECKIN","LEADERBOARD","ANALYTICS_READ"]'),
('VIEWER', 'Viewer', 'Read-only access to analytics, registrations, and CMS previews', '["ANALYTICS_READ","REGISTRATIONS_READ","CMS_READ"]');

INSERT INTO events (
    slug, edition_year, name, tagline, description,
    event_start_at, event_end_at, countdown_at,
    venue, location, total_prize_pool, status, is_default, cms_version, published_at
) VALUES (
    'it-infinitum-2027',
    2027,
    'IT INFINITUM 2027',
    'CODE BEYOND LIMITS. BUILD THE IMPOSSIBLE.',
    'A national-level 36-hour technical hackathon hosted by the Department of Information Technology at G.H. Raisoni College of Engineering, Nagpur in association with BITS Forum and ACM Forum.',
    '2027-02-19 09:00:00',
    '2027-02-20 21:00:00',
    '2027-02-19 09:00:00',
    'GHRCE Auditorium & Innovation Block, CRPF Gate No. 3, Hingna Road',
    'Nagpur, Maharashtra, India',
    '₹50,000',
    'PUBLISHED',
    TRUE,
    1,
    CURRENT_TIMESTAMP
);

INSERT INTO event_settings (
    event_id, fee_per_participant, currency, min_team_size, max_team_size,
    max_teams_capacity, registration_open, registration_start_at, registration_end_at,
    require_problem_statement, allow_participant_edits, certificates_enabled,
    leaderboard_enabled, check_in_enabled, razorpay_test_mode, team_id_prefix
) VALUES (
    1, 100, 'INR', 1, 4,
    150, TRUE, '2026-12-01 00:00:00', '2027-02-15 23:59:59',
    TRUE, TRUE, FALSE,
    TRUE, TRUE, TRUE, 'ITI27'
);

-- Seed 14 CMS Sections (plus Leaderboard) so every public website section is 100% DB-driven
INSERT INTO cms_sections (event_id, section_key, title, display_order, is_enabled, draft_content, published_content, workflow_status, updated_by) VALUES
(1, 'hero', 'Home', 1, TRUE,
'{"badge":"NATIONAL-LEVEL 36-HOUR HACKATHON • EDITION 2027","headline":"IT INFINITUM 2027","subheadline":"CODE BEYOND LIMITS. BUILD THE IMPOSSIBLE.","summary":"Convergence of elite student innovators across India. Forge resilient systems at the edge of the multiverse before the countdown hits zero.","primaryCta":"INITIATE REGISTRATION","secondaryCta":"EXPLORE TRACKS","organizersLabel":"BITS FORUM × ACM FORUM • DEPT OF IT, GHRCE NAGPUR","highlights":["36 Hours Non-Stop Build","₹50,000+ Prize Pool","8 Frontier Tracks","National Industry Jury"]}',
'{"badge":"NATIONAL-LEVEL 36-HOUR HACKATHON • EDITION 2027","headline":"IT INFINITUM 2027","subheadline":"CODE BEYOND LIMITS. BUILD THE IMPOSSIBLE.","summary":"Convergence of elite student innovators across India. Forge resilient systems at the edge of the multiverse before the countdown hits zero.","primaryCta":"INITIATE REGISTRATION","secondaryCta":"EXPLORE TRACKS","organizersLabel":"BITS FORUM × ACM FORUM • DEPT OF IT, GHRCE NAGPUR","highlights":["36 Hours Non-Stop Build","₹50,000+ Prize Pool","8 Frontier Tracks","National Industry Jury"]}',
'PUBLISHED', 'system@itinfinitum.in'),

(1, 'about_hackathon', 'About the Hackathon', 2, TRUE,
'{"heading":"THE MULTIVERSE CONVERGENCE","lead":"IT INFINITUM 2027 is the flagship national-level technical hackathon engineered to test architectural rigor, speed, and real-world impact.","bodyHtml":"<p>Over 36 intense hours, multidisciplinary teams of 1 to 4 builders assemble in Nagpur to engineer working prototypes across AI/ML, Cybersecurity, Blockchain, Healthcare, IoT, Web3, Cloud Computing, and Robotics.</p><p>With mentorship from senior systems architects, rapid checkpoint reviews, and high-stakes jury pitches, only the sharpest implementations survive the Doomsday clock.</p>","stats":[{"label":"Build Sprint","value":"36 Hours"},{"label":"Team Size","value":"1–4 Members"},{"label":"Problem Tracks","value":"8 Domains"},{"label":"Entry Fee","value":"₹100 / Member"}]}',
'{"heading":"THE MULTIVERSE CONVERGENCE","lead":"IT INFINITUM 2027 is the flagship national-level technical hackathon engineered to test architectural rigor, speed, and real-world impact.","bodyHtml":"<p>Over 36 intense hours, multidisciplinary teams of 1 to 4 builders assemble in Nagpur to engineer working prototypes across AI/ML, Cybersecurity, Blockchain, Healthcare, IoT, Web3, Cloud Computing, and Robotics.</p><p>With mentorship from senior systems architects, rapid checkpoint reviews, and high-stakes jury pitches, only the sharpest implementations survive the Doomsday clock.</p>","stats":[{"label":"Build Sprint","value":"36 Hours"},{"label":"Team Size","value":"1–4 Members"},{"label":"Problem Tracks","value":"8 Domains"},{"label":"Entry Fee","value":"₹100 / Member"}]}',
'PUBLISHED', 'system@itinfinitum.in'),

(1, 'about_college', 'About College and Department', 3, TRUE,
'{"institution":"G.H. Raisoni College of Engineering, Nagpur","department":"Department of Information Technology","accreditation":"An Autonomous Institute Affiliated to RTMNU • NAAC A+ Accredited","bodyHtml":"<p>G.H. Raisoni College of Engineering (GHRCE), Nagpur is a premier autonomous engineering institution fostering applied research, patent creation, and deep-tech entrepreneurship in Central India.</p><p>The Department of Information Technology drives high-impact national technical conclaves, AI & cybersecurity labs, and industry-backed innovation ecosystems.</p>","highlights":["NAAC A+ Autonomous Institution","Center of Excellence in AI & Cloud","Dedicated 24/7 Innovation & Prototyping Labs"]}',
'{"institution":"G.H. Raisoni College of Engineering, Nagpur","department":"Department of Information Technology","accreditation":"An Autonomous Institute Affiliated to RTMNU • NAAC A+ Accredited","bodyHtml":"<p>G.H. Raisoni College of Engineering (GHRCE), Nagpur is a premier autonomous engineering institution fostering applied research, patent creation, and deep-tech entrepreneurship in Central India.</p><p>The Department of Information Technology drives high-impact national technical conclaves, AI & cybersecurity labs, and industry-backed innovation ecosystems.</p>","highlights":["NAAC A+ Autonomous Institution","Center of Excellence in AI & Cloud","Dedicated 24/7 Innovation & Prototyping Labs"]}',
'PUBLISHED', 'system@itinfinitum.in'),

(1, 'organizers', 'BITS Forum and ACM Forum', 4, TRUE,
'{"heading":"COMMAND ALLIANCE: BITS FORUM × ACM FORUM","subheading":"Two premier student-led technical powerhouses uniting to orchestrate IT INFINITUM 2027.","cards":[{"name":"BITS Forum","role":"Departmental Technical Society • IT","description":"Bureau of Information Technology Students (BITS) empowers peer-to-peer engineering, national coding marathons, and hands-on system design workshops at GHRCE."},{"name":"ACM Student Chapter","role":"Association for Computing Machinery • GHRCE","description":"Connecting GHRCE builders with the global ACM computing research network, algorithmic rigor, and world-class technical mentorship."}]}',
'{"heading":"COMMAND ALLIANCE: BITS FORUM × ACM FORUM","subheading":"Two premier student-led technical powerhouses uniting to orchestrate IT INFINITUM 2027.","cards":[{"name":"BITS Forum","role":"Departmental Technical Society • IT","description":"Bureau of Information Technology Students (BITS) empowers peer-to-peer engineering, national coding marathons, and hands-on system design workshops at GHRCE."},{"name":"ACM Student Chapter","role":"Association for Computing Machinery • GHRCE","description":"Connecting GHRCE builders with the global ACM computing research network, algorithmic rigor, and world-class technical mentorship."}]}',
'PUBLISHED', 'system@itinfinitum.in'),

(1, 'tracks', 'Hackathon Tracks', 5, TRUE,
'{"heading":"FRONTIER BATTLEGROUNDS","subheading":"Select your specialization domain across 8 high-impact engineering tracks."}',
'{"heading":"FRONTIER BATTLEGROUNDS","subheading":"Select your specialization domain across 8 high-impact engineering tracks."}',
'PUBLISHED', 'system@itinfinitum.in'),

(1, 'problems', 'Problem Statements', 6, TRUE,
'{"heading":"MISSION DIRECTIVES","subheading":"Choose an industry-curated challenge or align your architecture with a track-specific problem statement."}',
'{"heading":"MISSION DIRECTIVES","subheading":"Choose an industry-curated challenge or align your architecture with a track-specific problem statement."}',
'PUBLISHED', 'system@itinfinitum.in'),

(1, 'timeline', 'Event Timeline', 7, TRUE,
'{"heading":"COUNTDOWN SEQUENCE","subheading":"Every milestone from portal activation to the grand finale verdict."}',
'{"heading":"COUNTDOWN SEQUENCE","subheading":"Every milestone from portal activation to the grand finale verdict."}',
'PUBLISHED', 'system@itinfinitum.in'),

(1, 'prizes', 'Prize Pool', 8, TRUE,
'{"heading":"THE VAULT & BOUNTIES","subheading":"Compete for cash bounties, industry fast-tracks, and national honors."}',
'{"heading":"THE VAULT & BOUNTIES","subheading":"Compete for cash bounties, industry fast-tracks, and national honors."}',
'PUBLISHED', 'system@itinfinitum.in'),

(1, 'sponsors', 'Sponsors and Partners', 9, TRUE,
'{"heading":"ALLIED SYNDICATES & PARTNERS","subheading":"Organizations powering innovation, infrastructure, and prizes at IT INFINITUM 2027."}',
'{"heading":"ALLIED SYNDICATES & PARTNERS","subheading":"Organizations powering innovation, infrastructure, and prizes at IT INFINITUM 2027."}',
'PUBLISHED', 'system@itinfinitum.in'),

(1, 'registration', 'Registration', 10, TRUE,
'{"heading":"DEPLOY YOUR SQUAD","subheading":"Assemble 1 to 4 builders. Entry fee is calculated dynamically per participant and secured via Razorpay."}',
'{"heading":"DEPLOY YOUR SQUAD","subheading":"Assemble 1 to 4 builders. Entry fee is calculated dynamically per participant and secured via Razorpay."}',
'PUBLISHED', 'system@itinfinitum.in'),

(1, 'rules', 'Rules and Guidelines', 11, TRUE,
'{"heading":"PROTOCOL & CODE OF CONDUCT","rules":["Teams must consist of 1 to 4 currently enrolled college/university students (valid Student ID mandatory at check-in).","All code, designs, and models must be authored during the 36-hour hackathon window. Open-source libraries and APIs are permitted with attribution.","A participant may belong to only one registered team across the event.","Registration is confirmed ONLY upon successful Razorpay payment verification.","Plagiarism, pre-built projects, or misconduct results in immediate disqualification.","Jury and organizing committee decisions are final and binding."]}',
'{"heading":"PROTOCOL & CODE OF CONDUCT","rules":["Teams must consist of 1 to 4 currently enrolled college/university students (valid Student ID mandatory at check-in).","All code, designs, and models must be authored during the 36-hour hackathon window. Open-source libraries and APIs are permitted with attribution.","A participant may belong to only one registered team across the event.","Registration is confirmed ONLY upon successful Razorpay payment verification.","Plagiarism, pre-built projects, or misconduct results in immediate disqualification.","Jury and organizing committee decisions are final and binding."]}',
'PUBLISHED', 'system@itinfinitum.in'),

(1, 'faqs', 'FAQs', 12, TRUE,
'{"heading":"INTELLIGENCE BRIEFING (FAQS)","subheading":"Clear answers before you enter the arena."}',
'{"heading":"INTELLIGENCE BRIEFING (FAQS)","subheading":"Clear answers before you enter the arena."}',
'PUBLISHED', 'system@itinfinitum.in'),

(1, 'contact', 'Contact', 13, TRUE,
'{"heading":"COMMAND CENTER & CONTACT","email":"contact@itinfinitum.in","phone":"+91 98230 02027","address":"Department of Information Technology, G.H. Raisoni College of Engineering, CRPF Gate No. 3, Hingna Road, Nagpur - 440016","coordinators":[{"name":"Aarav Deshmukh","role":"BITS Forum Lead","phone":"+91 98230 11223"},{"name":"Ananya Kulkarni","role":"ACM Chapter Chair","phone":"+91 98230 44556"}]}',
'{"heading":"COMMAND CENTER & CONTACT","email":"contact@itinfinitum.in","phone":"+91 98230 02027","address":"Department of Information Technology, G.H. Raisoni College of Engineering, CRPF Gate No. 3, Hingna Road, Nagpur - 440016","coordinators":[{"name":"Aarav Deshmukh","role":"BITS Forum Lead","phone":"+91 98230 11223"},{"name":"Ananya Kulkarni","role":"ACM Chapter Chair","phone":"+91 98230 44556"}]}',
'PUBLISHED', 'system@itinfinitum.in'),

(1, 'footer', 'Footer', 14, TRUE,
'{"copyright":"© 2027 IT INFINITUM • Department of Information Technology, GHRCE Nagpur. Powered by BITS Forum × ACM Forum.","note":"Original event platform engineered for multi-edition national hackathons.","socialLinks":[{"label":"GitHub","url":"https://github.com"},{"label":"LinkedIn","url":"https://linkedin.com"},{"label":"Instagram","url":"https://instagram.com"},{"label":"X / Twitter","url":"https://x.com"}]}',
'{"copyright":"© 2027 IT INFINITUM • Department of Information Technology, GHRCE Nagpur. Powered by BITS Forum × ACM Forum.","note":"Original event platform engineered for multi-edition national hackathons.","socialLinks":[{"label":"GitHub","url":"https://github.com"},{"label":"LinkedIn","url":"https://linkedin.com"},{"label":"Instagram","url":"https://instagram.com"},{"label":"X / Twitter","url":"https://x.com"}]}',
'PUBLISHED', 'system@itinfinitum.in'),

(1, 'leaderboard', 'Live Leaderboard', 15, TRUE,
'{"heading":"LIVE MULTIVERSE STANDINGS","subheading":"Real-time evaluation scores published by the jury panel."}',
'{"heading":"LIVE MULTIVERSE STANDINGS","subheading":"Real-time evaluation scores published by the jury panel."}',
'PUBLISHED', 'system@itinfinitum.in');

-- Seed 8 Tracks
INSERT INTO tracks (event_id, name, slug, icon, short_description, detailed_description, color_accent, display_order, is_published) VALUES
(1, 'AI/ML', 'ai-ml', 'Brain', 'Autonomous agents, multimodal foundation models, edge inference, and predictive intelligence.', 'Build production-grade machine learning pipelines, agentic workflows, or applied computer vision / NLP systems solving real societal bottlenecks.', '#E11D48', 1, TRUE),
(1, 'Cybersecurity', 'cybersecurity', 'ShieldAlert', 'Zero-trust defense, threat telemetry, autonomous SOC tooling, and cryptographic resilience.', 'Engineer defensive security architectures, real-time anomaly detection, or privacy-preserving identity tooling.', '#D4AF37', 2, TRUE),
(1, 'Blockchain', 'blockchain', 'Blocks', 'Verifiable ledgers, cross-chain settlement, zero-knowledge proofs, and supply-chain provenance.', 'Design auditable smart contracts and decentralized protocols with transparent cryptographic guarantees.', '#F59E0B', 3, TRUE),
(1, 'Healthcare', 'healthcare', 'HeartPulse', 'Clinical triage AI, diagnostic imaging support, interoperable EHRs, and rural telemedicine.', 'Create accessible health-tech systems enabling faster triage, remote patient monitoring, and medical data security.', '#EF4444', 4, TRUE),
(1, 'IoT', 'iot', 'Cpu', 'Smart grid telemetry, industrial edge sensors, disaster response meshes, and low-power firmware.', 'Connect embedded hardware or simulated sensor meshes to real-time cloud dashboards and automated actuators.', '#F97316', 5, TRUE),
(1, 'Web3', 'web3', 'Globe', 'Decentralized identity, creator economies, DAO governance, and trustless collaboration platforms.', 'Build intuitive decentralized applications with seamless onboarding and verifiable user ownership.', '#EAB308', 6, TRUE),
(1, 'Cloud Computing', 'cloud-computing', 'Cloud', 'Self-healing Kubernetes orchestration, FinOps optimization, serverless pipelines, and multi-region resilience.', 'Architect high-availability cloud-native tooling, observability stacks, and automated DevSecOps workflows.', '#DC2626', 7, TRUE),
(1, 'Robotics', 'robotics', 'Bot', 'Autonomous navigation, swarm coordination, ROS2 simulation, and precision actuation.', 'Demonstrate intelligent perception, path planning, or digital-twin robotics control for hazardous or industrial tasks.', '#B45309', 8, TRUE);

-- Seed Problem Statements
INSERT INTO problem_statements (event_id, track_id, code, title, description, difficulty, deliverables, is_published, display_order) VALUES
(1, 1, 'ITI-AI-01', 'Multimodal Emergency Triage & Dispatch Copilot', 'Build an AI copilot that ingests noisy voice, image, and sensor feeds during urban disasters to prioritize emergency dispatch with explainable confidence scores.', 'HARD', 'Working demo API, model evaluation report, live dispatch dashboard', TRUE, 1),
(1, 2, 'ITI-SEC-01', 'Real-Time API & Prompt-Injection Firewall', 'Create a low-latency reverse proxy and telemetry engine that detects adversarial payloads, credential exfiltration, and anomalous API sequences in real time.', 'HARD', 'Proxy prototype, benchmark latency metrics, attack simulation logs', TRUE, 2),
(1, 3, 'ITI-BLK-01', 'Tamper-Proof Academic & Skill Credential Ledger', 'Design a verifiable credential issuance and instant QR verification protocol eliminating fake certificates across universities and recruiters.', 'MEDIUM', 'Smart contract, issuer/verifier web portal, gas analysis', TRUE, 3),
(1, 4, 'ITI-HLT-01', 'Offline-First Rural Maternal & Chronic Care Assistant', 'Develop an offline-capable mobile/web clinical companion with vernacular voice guidance and automated risk flagging when connectivity returns.', 'MEDIUM', 'PWA/App prototype, sync engine, clinician alert console', TRUE, 4),
(1, 5, 'ITI-IOT-01', 'Predictive Substation & Microgrid Fault Mesh', 'Stream simulated or physical IoT telemetry to detect transformer thermal anomalies and isolate grid faults before cascading blackouts occur.', 'MEDIUM', 'MQTT ingestion pipeline, anomaly detector, live map UI', TRUE, 5),
(1, 6, 'ITI-W3-01', 'Sybil-Resistant Quadratic Grant & Bounty Platform', 'Implement a Web3 public-goods funding platform using privacy-preserving identity proofs to stop bot collusion in community voting.', 'HARD', 'dApp UI, verification middleware, simulation test suite', TRUE, 6),
(1, 7, 'ITI-CLD-01', 'Carbon-Aware Autonomous Workload Scheduler', 'Build a Kubernetes/cloud scheduler that dynamically shifts batch compute workloads across regions based on live grid carbon intensity and spot pricing.', 'HARD', 'Scheduler service, telemetry simulator, cost/carbon savings report', TRUE, 7),
(1, 8, 'ITI-ROB-01', 'Autonomous Search-and-Rescue Swarm Simulator', 'Simulate multi-agent drone/rover coordination in GPS-denied collapsed structures using SLAM or decentralized frontier exploration.', 'HARD', 'Simulation environment, pathing algorithms, mission telemetry UI', TRUE, 8);

-- Seed Timeline Events
INSERT INTO timeline_events (event_id, title, phase_label, description, starts_at, ends_at, location, display_order, is_published) VALUES
(1, 'Registration & Portal Activation', 'PHASE 01', 'Team formation, track selection, and Razorpay registration verification opens nationwide.', '2026-12-01 00:00:00', '2027-02-15 23:59:00', 'Online Portal', 1, TRUE),
(1, 'Problem Statement Briefing & Team Shortlist', 'PHASE 02', 'Finalist confirmation emails, QR entry passes, and technical briefing webinar.', '2027-02-16 18:00:00', '2027-02-16 19:30:00', 'Virtual Briefing', 2, TRUE),
(1, 'On-Campus QR Check-In & Opening Ceremony', 'DAY 01', 'Physical verification at GHRCE Nagpur, badge distribution, and keynote address by BITS & ACM leads.', '2027-02-19 08:00:00', '2027-02-19 10:00:00', 'GHRCE Main Auditorium', 3, TRUE),
(1, '36-Hour Hacking Begins', 'BUILD SPRINT', 'Countdown activates. Mentorship desks open across all 8 tracks.', '2027-02-19 10:00:00', '2027-02-20 14:00:00', 'Innovation Block Labs', 4, TRUE),
(1, 'Midnight Architecture Checkpoint', 'CHECKPOINT 01', 'First technical evaluation by industry mentors and BITS/ACM technical chairs.', '2027-02-20 00:00:00', '2027-02-20 02:00:00', 'Innovation Block Labs', 5, TRUE),
(1, 'Final Code Freeze & Grand Jury Pitch', 'FINALE', 'Repositories locked. Top squads present live prototypes to the national jury.', '2027-02-20 14:00:00', '2027-02-20 19:00:00', 'GHRCE Main Auditorium', 6, TRUE),
(1, 'Valedictory & Prize Distribution', 'CONVERGENCE', 'Winners crowned, ₹50,000+ prize vault unlocked, and certificates issued.', '2027-02-20 19:30:00', '2027-02-20 21:00:00', 'GHRCE Main Auditorium', 7, TRUE);

-- Seed Prizes
INSERT INTO prizes (event_id, title, rank_order, amount_display, amount_value, category, description, perks, is_published) VALUES
(1, 'Doomsday Grand Champion', 1, '₹25,000', 25000, 'MAIN', 'Overall #1 team delivering breakthrough architecture, execution, and live demo impact.', 'Trophy + Gold Certificates + Internship Fast-Track + Cloud Credits', TRUE),
(1, 'Multiverse First Runner-Up', 2, '₹15,000', 15000, 'MAIN', 'Second highest overall score across technical rigor and real-world feasibility.', 'Trophy + Silver Certificates + Mentorship Cohort', TRUE),
(1, 'Nexus Second Runner-Up', 3, '₹10,000', 10000, 'MAIN', 'Third overall rank demonstrating remarkable engineering craft within 36 hours.', 'Trophy + Bronze Certificates + Tech Swag', TRUE),
(1, 'Best All-Women / Diversity Squad', 4, 'Special Honor + Goodies', 0, 'SPECIAL', 'Recognizing exceptional technical leadership by an underrepresented or all-women team.', 'Certificate of Excellence + Developer Kit', TRUE),
(1, 'Best First-Year Innovators', 5, 'Special Honor + Goodies', 0, 'SPECIAL', 'Awarded to the highest-scoring freshman squad competing against national seniors.', 'Certificate of Excellence + ACM Membership Grant', TRUE);

-- Seed Sponsors
INSERT INTO sponsors (event_id, name, tier, logo_url, website_url, benefits, display_order, is_published) VALUES
(1, 'GHRCE Innovation Council', 'TITLE', NULL, 'https://ghrce.raisoni.net', 'Title Institutional Patron & Infrastructure Host', 1, TRUE),
(1, 'BITS Forum GHRCE', 'PLATINUM', NULL, 'https://ghrce.raisoni.net', 'Organizing Technical Society & Lab Partner', 2, TRUE),
(1, 'ACM Student Chapter GHRCE', 'PLATINUM', NULL, 'https://acm.org', 'Global Computing Network & Jury Partner', 3, TRUE),
(1, 'Razorpay Sandbox Partner', 'GOLD', NULL, 'https://razorpay.com', 'Official Payment Gateway Infrastructure', 4, TRUE),
(1, 'Central India Cloud Guild', 'SILVER', NULL, 'https://example.org', 'Cloud Credits & Architecture Mentorship', 5, TRUE);

-- Seed FAQs
INSERT INTO faqs (event_id, question, answer, category, display_order, is_published) VALUES
(1, 'Who is eligible to participate in IT INFINITUM 2027?', 'Undergraduate and postgraduate students from any recognized college or university across India are eligible. A valid college ID card is required at check-in.', 'Eligibility', 1, TRUE),
(1, 'What is the allowed team size and registration fee?', 'Teams can have 1 to 4 members (including the team leader). The registration fee is ₹100 per participant (₹100 for 1 member, ₹200 for 2, ₹300 for 3, ₹400 for 4).', 'Registration', 2, TRUE),
(1, 'When is my team registration officially confirmed?', 'Your team slot and unique Team ID are confirmed immediately after your Razorpay payment is verified on our servers. You can download your Confirmation PDF and Receipt from the Participant Dashboard.', 'Payment', 3, TRUE),
(1, 'Can I edit my team details after registering?', 'Yes, permitted team details such as member college, year, or problem statement can be updated from the Participant Dashboard while edits are enabled by the organizers.', 'Dashboard', 4, TRUE),
(1, 'Are pre-built projects allowed?', 'No. All core implementation and prototypes must be built during the 36-hour hackathon window. Standard open-source frameworks and public APIs are allowed.', 'Rules', 5, TRUE);

-- Seed Initial Announcement
INSERT INTO announcements (event_id, title, message, priority, target_audience, is_published, published_at, created_by) VALUES
(1, 'IT INFINITUM 2027 Registration Portal is LIVE', 'Assemble your 1–4 member squad and lock your slot before capacity fills. Dynamic passes and QR check-in codes are issued instantly upon payment verification.', 'URGENT', 'ALL', TRUE, CURRENT_TIMESTAMP, 'system@itinfinitum.in');
