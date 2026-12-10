export const cloudSpaces = [
  { id: "college", ar: "الكليات", en: "Colleges", route: "/signup?type=college", arDetail: "أقسام أكاديمية، أعضاء هيئة تدريس، وطلاب في مساحة واحدة.", enDetail: "Academic departments, faculty and students in one workspace." },
  { id: "institute", ar: "المعاهد", en: "Institutes", route: "/signup?type=institute", arDetail: "نظّم برامجك التعليمية وإدارة المعهد من مكان واحد.", enDetail: "Bring your educational programs and institute administration together." },
  { id: "school", ar: "المدارس", en: "Schools", route: "/signup?type=school", arDetail: "مساحة للمعلمين والطلاب تجمع المواد والدروس والواجبات.", enDetail: "A space for teachers, students, subjects, lessons and homework." },
  { id: "language", ar: "مراكز اللغة", en: "Language centers", route: "/signup?type=language_center", arDetail: "اجمع مستويات اللغة ومدرّسيك ومتعلميك تحت هويتك.", enDetail: "Bring language levels, instructors and learners under your identity." },
  { id: "training", ar: "مراكز التدريب", en: "Training centers", route: "/signup?type=training_center", arDetail: "بيئة لبرامجك التدريبية ومحتواك وفريقك التعليمي.", enDetail: "A home for your training programs, content and teaching team." },
  { id: "tutoring", ar: "السناتر التعليمية", en: "Tutoring centers", route: "/signup?type=tutoring_center", arDetail: "مساحة متكاملة للسنتر التعليمي، الحصص، الملازم، والاختبارات السريعة.", enDetail: "Complete workspace for tutoring centers, sessions, sheets, and quizzes." },
] as const;

export const retiredPlatformEntries = ["/courses", "/courses/browse", "/courses/catalog", "/book-store", "/book-store/catalog", "/book-store/browse", "/school-platform"] as const;