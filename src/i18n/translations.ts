import type { Language } from '../types/eco';

export interface Translations {
  brand: string;
  nav: {
    home: string;
    scanner: string;
    assistant: string;
    centres: string;
    report: string;
    dashboard: string;
    admin: string;
    signIn: string;
    signOut: string;
  };
  hero: {
    kicker: string;
    title: string;
    subtitle: string;
    primaryCta: string;
    secondaryCta: string;
    metric1Label: string;
    metric1Value: string;
    metric2Label: string;
    metric2Value: string;
    metric3Label: string;
    metric3Value: string;
    metric4Label: string;
    metric4Value: string;
  };
  landing: {
    featuresTitle: string;
    featuresSubtitle: string;
    feat1Title: string;
    feat1Desc: string;
    feat2Title: string;
    feat2Desc: string;
    feat3Title: string;
    feat3Desc: string;
    feat4Title: string;
    feat4Desc: string;
    categoriesTitle: string;
    categoriesSubtitle: string;
    safetyNoteTitle: string;
    safetyNoteDesc: string;
    startScanCta: string;
    openMapCta: string;
    openGuideCta: string;
  };
  scanner: {
    title: string;
    subtitle: string;
    dropHint: string;
    uploadBtn: string;
    cameraBtn: string;
    analyzeBtn: string;
    analyzing: string;
    retakeBtn: string;
    fileHint: string;
    unclearTitle: string;
    uploadAnother: string;
    itemLabel: string;
    materialLabel: string;
    categoryLabel: string;
    confidenceLabel: string;
    recyclabilityLabel: string;
    binLabel: string;
    segregationTitle: string;
    disposalTitle: string;
    recyclingTitle: string;
    reuseTitle: string;
    compostingTitle: string;
    safetyTitle: string;
    localTitle: string;
    findCentresBtn: string;
    askChatbotBtn: string;
    savedNote: string;
    notSavedNote: string;
    noImageError: string;
  };
  assistant: {
    title: string;
    subtitle: string;
    guidesTab: string;
    chatTab: string;
    binLabel: string;
    instructionsLabel: string;
    reuseLabel: string;
    compostLabel: string;
    safetyLabel: string;
    referenceTag: string;
    verifiedTag: string;
    chatPlaceholder: string;
    sendBtn: string;
    chatEmptyTitle: string;
    chatEmptySubtitle: string;
    quickPrompts: string[];
  };
  centres: {
    title: string;
    subtitle: string;
    allFilter: string;
    verifiedOnly: string;
    sampleNotice: string;
    verifiedLabel: string;
    sampleLabel: string;
    directionsBtn: string;
    hoursLabel: string;
    acceptsLabel: string;
    locateMe: string;
    noResults: string;
  };
  report: {
    title: string;
    subtitle: string;
    locationLabel: string;
    locationPlaceholder: string;
    useGpsBtn: string;
    wasteTypeLabel: string;
    descLabel: string;
    descPlaceholder: string;
    photoLabel: string;
    photoHint: string;
    nameLabel: string;
    namePlaceholder: string;
    submitBtn: string;
    submitting: string;
    successMsg: string;
    recentTitle: string;
    emptyTitle: string;
    mongoNotice: string;
  };
  dashboard: {
    title: string;
    subtitle: string;
    totalScans: string;
    recycledItems: string;
    compostItems: string;
    co2Saved: string;
    weightDiverted: string;
    reportsFiled: string;
    categoryChartTitle: string;
    recentActivityTitle: string;
    recentReportsTitle: string;
    emptyScansTitle: string;
    emptyScansSubtitle: string;
    signInPrompt: string;
    mongoRequiredNote: string;
  };
  admin: {
    title: string;
    subtitle: string;
    overviewTab: string;
    usersTab: string;
    scansTab: string;
    centresTab: string;
    guidesTab: string;
    reportsTab: string;
    addCentreBtn: string;
    saveGuideBtn: string;
    updateStatusBtn: string;
    totalUsers: string;
    totalScans: string;
    pendingReports: string;
    verifiedCentres: string;
    deleteBtn: string;
  };
  auth: {
    signInTitle: string;
    registerTitle: string;
    adminTitle: string;
    nameLabel: string;
    emailLabel: string;
    passwordLabel: string;
    passcodeLabel: string;
    submitSignIn: string;
    submitRegister: string;
    submitAdminClaim: string;
    submitPasscode: string;
    switchToRegister: string;
    switchToSignIn: string;
    switchToAdmin: string;
    mongoMissingWarning: string;
    adminClaimHint: string;
    close: string;
  };
  setup: {
    mongoTitle: string;
    mongoBody: string;
    geminiTitle: string;
    geminiBody: string;
  };
  footer: {
    copyright: string;
    note: string;
  };
}

export const TRANSLATIONS: Record<Language, Translations> = {
  en: {
    brand: 'EcoBot AI',
    nav: {
      home: 'Overview',
      scanner: 'Identify',
      assistant: 'Assistant',
      centres: 'Centres',
      report: 'Report',
      dashboard: 'Dashboard',
      admin: 'Admin',
      signIn: 'Sign in',
      signOut: 'Sign out',
    },
    hero: {
      kicker: 'Smart Waste Management Assistant',
      title: 'Photograph any waste item. Sort it safely the first time.',
      subtitle:
        'EcoBot AI recognises household materials straight from a photo—no typing required—then gives clear segregation, recycling, composting, and safety instructions in English, Kannada, and Hindi.',
      primaryCta: 'Scan a Waste Item',
      secondaryCta: 'Explore Disposal Guide',
      metric1Label: 'Supported waste streams',
      metric1Value: '11',
      metric2Label: 'Supported languages',
      metric2Value: '3',
      metric3Label: 'Photo input required',
      metric3Value: 'No typing',
      metric4Label: 'Safety guardrails',
      metric4Value: 'Built in',
    },
    landing: {
      featuresTitle: 'Everything needed for cleaner daily sorting',
      featuresSubtitle:
        'From quick kitchen-counter scans to finding authorised e-waste drop-offs and reporting illegal dumping in your neighbourhood.',
      feat1Title: '01. Photo-based waste identification',
      feat1Desc: 'Upload or capture any item directly with your camera. Vision AI detects the item, material, confidence level, and correct bin without asking you to type a name.',
      feat2Title: '02. Safe disposal & composting guidance',
      feat2Desc: 'Practical reuse ideas, wet-waste composting ratios, and strict hazard rules for batteries, electronics, chemicals, and medical waste.',
      feat3Title: '03. Nearby recycling centre map',
      feat3Desc: 'Browse interactive OpenStreetMap pins with accepted waste types and directions. Verified centres are always clearly separated from sample listings.',
      feat4Title: '04. Illegal dumping reports & tracking',
      feat4Desc: 'Attach a photo, GPS coordinates, waste type, and description so community moderators and admins can review and resolve dumping sites.',
      categoriesTitle: 'Eleven waste categories supported out of the box',
      categoriesSubtitle: 'Select any category below to open its full segregation, reuse, composting, and safety instructions.',
      safetyNoteTitle: 'Built for hazardous and medical waste safety',
      safetyNoteDesc:
        'Batteries, chemical containers, electronic circuit boards, needles, and expired medicines never belong in regular bins or drains. EcoBot AI highlights safe handover steps automatically.',
      startScanCta: 'Open AI Scanner',
      openMapCta: 'Open Recycling Map',
      openGuideCta: 'Read Guide',
    },
    scanner: {
      title: 'AI Waste Image Recognition',
      subtitle: 'Upload or take a photo of a waste item. No need to type its name—EcoBot AI identifies the material and disposal path for you.',
      dropHint: 'Drag and drop a clear waste photo here, or use the buttons below.',
      uploadBtn: 'Upload Photo',
      cameraBtn: 'Use Camera',
      analyzeBtn: 'Identify Waste Item',
      analyzing: 'Analysing photograph...',
      retakeBtn: 'Choose Another Photo',
      fileHint: 'Supports JPEG, PNG, and WebP up to 5 MB.',
      unclearTitle: 'Image is too unclear to identify reliably',
      uploadAnother: 'Upload a Clearer Photo',
      itemLabel: 'Detected item',
      materialLabel: 'Material',
      categoryLabel: 'Category',
      confidenceLabel: 'Confidence',
      recyclabilityLabel: 'Recyclability',
      binLabel: 'Recommended bin',
      segregationTitle: 'Segregation Method',
      disposalTitle: 'Safe Disposal Steps',
      recyclingTitle: 'Recycling Possibilities',
      reuseTitle: 'Reuse Ideas',
      compostingTitle: 'Composting Guidance',
      safetyTitle: 'Safety Precautions',
      localTitle: 'Local Disposal Recommendation',
      findCentresBtn: 'Find Nearby Centres',
      askChatbotBtn: 'Ask EcoBot a Follow-Up',
      savedNote: 'Saved to your identification history.',
      notSavedNote: 'Analysis complete. Sign in with Google to save scan history across sessions.',
      noImageError: 'Please upload or capture a photo first.',
    },
    assistant: {
      title: 'Smart Disposal Assistant',
      subtitle: 'Browse practical waste segregation guides across 11 categories or ask EcoBot AI about recycling, composting, and pollution prevention.',
      guidesTab: 'Disposal Guides',
      chatTab: 'AI Chatbot',
      binLabel: 'Dustbin / Drop-off',
      instructionsLabel: 'Segregation & disposal steps',
      reuseLabel: 'Reuse ideas',
      compostLabel: 'Composting instructions',
      safetyLabel: 'Safety precautions',
      referenceTag: 'Reference guide',
      verifiedTag: 'Admin managed',
      chatPlaceholder: 'Ask about composting, plastic recycling, battery safety, or reducing pollution...',
      sendBtn: 'Send',
      chatEmptyTitle: 'Ask EcoBot AI anything about waste and recycling',
      chatEmptySubtitle: 'Get practical answers on home composting, contamination rules, e-waste drop-offs, and safe hazardous handling.',
      quickPrompts: [
        'How do I start home composting in an apartment?',
        'How should I safely dispose of swollen lithium batteries?',
        'Which plastics are actually recyclable in dry waste?',
        'What should I do with expired medicines?',
      ],
    },
    centres: {
      title: 'Nearby Recycling Centres',
      subtitle: 'Interactive OpenStreetMap directory of collection points, dry-waste hubs, composting stations, and safe hazardous drop-offs.',
      allFilter: 'All',
      verifiedOnly: 'Verified only',
      sampleNotice: 'Sample data notice: Entries marked "Sample data" are demonstration listings. Please verify hours and accepted materials locally before visiting.',
      verifiedLabel: 'Verified location',
      sampleLabel: 'Sample data',
      directionsBtn: 'Open Directions',
      hoursLabel: 'Hours',
      acceptsLabel: 'Accepted materials',
      locateMe: 'Center Near Me',
      noResults: 'No centres match the selected filter.',
    },
    report: {
      title: 'Report Illegal Dumping',
      subtitle: 'Help keep neighbourhoods clean by reporting unmanaged waste sites with photo evidence and location details.',
      locationLabel: 'Location or landmark',
      locationPlaceholder: 'e.g. Near 4th Cross park gate, Indiranagar',
      useGpsBtn: 'Use Current Location',
      wasteTypeLabel: 'Primary waste type',
      descLabel: 'Incident description',
      descPlaceholder: 'Describe what kind of waste is dumped, approximate volume, and any safety hazards...',
      photoLabel: 'Photo evidence (optional, max 2.5 MB)',
      photoHint: 'JPEG, PNG, or WebP',
      nameLabel: 'Your name (optional)',
      namePlaceholder: 'Community reporter',
      submitBtn: 'Submit Report',
      submitting: 'Submitting report...',
      successMsg: 'Your dumping report has been recorded and queued for review.',
      recentTitle: 'Submitted Reports',
      emptyTitle: 'No illegal dumping reports submitted yet',
      mongoNotice: 'Sign in with Google to submit and track illegal dumping reports.',
    },
    dashboard: {
      title: 'Your Environmental Dashboard',
      subtitle: 'Real statistics calculated strictly from your saved waste identifications and reports—no placeholder numbers.',
      totalScans: 'Items identified',
      recycledItems: 'Recyclable / reusable',
      compostItems: 'Compostable',
      co2Saved: 'Est. CO₂ avoided',
      weightDiverted: 'Est. weight diverted',
      reportsFiled: 'Dumping reports',
      categoryChartTitle: 'Waste categories identified',
      recentActivityTitle: 'Recent identification activity',
      recentReportsTitle: 'Your recent dumping reports',
      emptyScansTitle: 'No saved scans yet',
      emptyScansSubtitle: 'Scan your first waste item to begin tracking real recycling and composting contributions.',
      signInPrompt: 'Sign in to view your saved identification history, impact totals, and submitted dumping reports.',
      mongoRequiredNote: 'Sign in with Google to load your personal scan history and impact stats.',
    },
    admin: {
      title: 'Admin Console',
      subtitle: 'Review registered users, waste identification history, recycling centres, disposal guides, and illegal dumping reports.',
      overviewTab: 'Overview',
      usersTab: 'Users',
      scansTab: 'Scan History',
      centresTab: 'Recycling Centres',
      guidesTab: 'Disposal Guides',
      reportsTab: 'Dumping Reports',
      addCentreBtn: 'Add Recycling Centre',
      saveGuideBtn: 'Save Guide',
      updateStatusBtn: 'Update',
      totalUsers: 'Registered users',
      totalScans: 'Total scans',
      pendingReports: 'Pending reports',
      verifiedCentres: 'Verified centres',
      deleteBtn: 'Delete',
    },
    auth: {
      signInTitle: 'Sign in to EcoBot AI',
      registerTitle: 'Create your account',
      adminTitle: 'Admin access',
      nameLabel: 'Full name',
      emailLabel: 'Email address',
      passwordLabel: 'Password',
      passcodeLabel: 'Admin passcode',
      submitSignIn: 'Sign in',
      submitRegister: 'Create account',
      submitAdminClaim: 'Create first admin account',
      submitPasscode: 'Unlock admin console',
      switchToRegister: 'New here? Create an account',
      switchToSignIn: 'Already have an account? Sign in',
      switchToAdmin: 'Admin access',
      mongoMissingWarning: 'Sign in with Google to access your account and saved history.',
      adminClaimHint: 'Sign in with the authorized administrator Google account to manage reports, guides, and verified centres.',
      close: 'Close',
    },
    setup: {
      mongoTitle: 'Cloud database ready',
      mongoBody: 'Your app is connected to Firebase Cloud Firestore. Sign in with Google to save scans, reports, and chat history.',
      geminiTitle: 'Gemini API setup needed',
      geminiBody: 'GEMINI_API_KEY is missing or not active yet. Configure it in Settings > Secrets to enable AI waste image recognition and chatbot replies.',
    },
    footer: {
      copyright: 'EcoBot AI · Smart Waste Management Assistant',
      note: 'Impact estimates are approximate single-item figures. Always verify local municipal guidelines for hazardous, e-waste, and medical disposal.',
    },
  },
  kn: {
    brand: 'EcoBot AI',
    nav: {
      home: 'ಮುಖಪುಟ',
      scanner: 'ಗುರುತಿಸಿ',
      assistant: 'ಸಹಾಯಕ',
      centres: 'ಕೇಂದ್ರಗಳು',
      report: 'ವರದಿ',
      dashboard: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
      admin: 'ಆಡಳಿತ',
      signIn: 'ಸೈನ್ ಇನ್',
      signOut: 'ಸೈನ್ ಔಟ್',
    },
    hero: {
      kicker: 'ಸ್ಮಾರ್ಟ್ ತ್ಯಾಜ್ಯ ನಿರ್ವಹಣಾ ಸಹಾಯಕ',
      title: 'ಯಾವುದೇ ತ್ಯಾಜ್ಯದ ಫೋಟೋ ತೆಗೆಯಿರಿ. ಮೊದಲ ಬಾರಿಯೇ ಸರಿಯಾಗಿ ವಿಂಗಡಿಸಿ.',
      subtitle:
        'ಹೆಸರು ಟೈಪ್ ಮಾಡುವ ಅಗತ್ಯವಿಲ್ಲ—ಫೋಟೋ ಮೂಲಕವೇ ತ್ಯಾಜ್ಯವನ್ನು ಗುರುತಿಸಿ ಕನ್ನಡ, ಇಂಗ್ಲಿಷ್ ಮತ್ತು ಹಿಂದಿಯಲ್ಲಿ ಸುರಕ್ಷಿತ ವಿಲೇವಾರಿ, ಮರುಬಳಕೆ ಮತ್ತು ಗೊಬ್ಬರ ತಯಾರಿಕೆ ಮಾರ್ಗದರ್ಶನ ಪಡೆಯಿರಿ.',
      primaryCta: 'ತ್ಯಾಜ್ಯ ಸ್ಕ್ಯಾನ್ ಮಾಡಿ',
      secondaryCta: 'ವಿಲೇವಾರಿ ಮಾರ್ಗದರ್ಶಿ',
      metric1Label: 'ಬೆಂಬಲಿತ ತ್ಯಾಜ್ಯ ವರ್ಗಗಳು',
      metric1Value: '11',
      metric2Label: 'ಭಾಷೆಗಳು',
      metric2Value: '3',
      metric3Label: 'ಫೋಟೋ ಇನ್‌ಪುಟ್',
      metric3Value: 'ಟೈಪ್ ಬೇಡ',
      metric4Label: 'ಸುರಕ್ಷತಾ ನಿಯಮಗಳು',
      metric4Value: 'ಒಳಗೊಂಡಿದೆ',
    },
    landing: {
      featuresTitle: 'ಸ್ವಚ್ಛ ದೈನಂದಿನ ವಿಂಗಡಣೆಗೆ ಅಗತ್ಯವಿರುವ ಎಲ್ಲಾ ಸೌಲಭ್ಯಗಳು',
      featuresSubtitle: 'ಅಡುಗೆಮನೆ ತ್ಯಾಜ್ಯ ಗುರುತಿಸುವಿಕೆಯಿಂದ ಹಿಡಿದು ಹತ್ತಿರದ ಇ-ತ್ಯಾಜ್ಯ ಕೇಂದ್ರಗಳನ್ನು ಹುಡುಕುವುದು ಮತ್ತು ಅಕ್ರಮ ಕಸ ಸುರಿಯುವುದನ್ನು ವರದಿ ಮಾಡುವವರೆಗೆ.',
      feat1Title: '01. ಫೋಟೋ ಆಧಾರಿತ ತ್ಯಾಜ್ಯ ಗುರುತಿಸುವಿಕೆ',
      feat1Desc: 'ಕ್ಯಾಮೆರಾ ಮೂಲಕ ಫೋಟೋ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ. AI ತಂತ್ರಜ್ಞಾನವು ವಸ್ತುವಿನ ಹೆಸರು, ವಸ್ತು, ವಿಶ್ವಾಸಾರ್ಹತೆ ಮತ್ತು ಸರಿಯಾದ ಡಸ್ಟ್‌ಬಿನ್ ತೋರಿಸುತ್ತದೆ.',
      feat2Title: '02. ಸುರಕ್ಷಿತ ವಿಲೇವಾರಿ ಮತ್ತು ಗೊಬ್ಬರ ಮಾರ್ಗದರ್ಶನ',
      feat2Desc: 'ಮರುಬಳಕೆ ಸಲಹೆಗಳು, ಹಸಿ ತ್ಯಾಜ್ಯ ಗೊಬ್ಬರ ತಯಾರಿಕೆ ಮತ್ತು ಬ್ಯಾಟರಿ, ರಾಸಾಯನಿಕ ಹಾಗೂ ವೈದ್ಯಕೀಯ ತ್ಯಾಜ್ಯಗಳಿಗೆ ಕಟ್ಟುನಿಟ್ಟಾದ ಸುರಕ್ಷತಾ ನಿಯಮಗಳು.',
      feat3Title: '03. ಹತ್ತಿರದ ಮರುಬಳಕೆ ಕೇಂದ್ರಗಳ ನಕ್ಷೆ',
      feat3Desc: 'OpenStreetMap ನಕ್ಷೆಯಲ್ಲಿ ದೃಢೀಕರಿಸಿದ ಕೇಂದ್ರಗಳು ಮತ್ತು ಮಾದರಿ ಕೇಂದ್ರಗಳನ್ನು ಸ್ಪಷ್ಟವಾಗಿ ಪ್ರತ್ಯೇಕಿಸಿ ನೋಡಿ.',
      feat4Title: '04. ಅಕ್ರಮ ತ್ಯಾಜ್ಯ ವರದಿ',
      feat4Desc: 'ಫೋಟೋ, ಸ್ಥಳ ಮತ್ತು ವಿವರಗಳೊಂದಿಗೆ ವರದಿ ಸಲ್ಲಿಸಿ ಮತ್ತು ಅದರ ಸ್ಥಿತಿಯನ್ನು ಪರಿಶೀಲಿಸಿ.',
      categoriesTitle: 'ಹನ್ನೊಂದು ಪ್ರಮುಖ ತ್ಯಾಜ್ಯ ವರ್ಗಗಳು',
      categoriesSubtitle: 'ಸಂಪೂರ್ಣ ವಿಂಗಡಣೆ ಮತ್ತು ಸುರಕ್ಷತಾ ಸೂಚನೆಗಳನ್ನು ನೋಡಲು ಯಾವುದೇ ವರ್ಗವನ್ನು ಆಯ್ಕೆಮಾಡಿ.',
      safetyNoteTitle: 'ಅಪಾಯಕಾರಿ ಮತ್ತು ವೈದ್ಯಕೀಯ ತ್ಯಾಜ್ಯಕ್ಕೆ ವಿಶೇಷ ಸುರಕ್ಷತೆ',
      safetyNoteDesc: 'ಬ್ಯಾಟರಿಗಳು, ರಾಸಾಯನಿಕಗಳು, ಇ-ತ್ಯಾಜ್ಯ ಮತ್ತು ಅವಧಿ ಮೀರಿದ ಔಷಧಿಗಳನ್ನು ಎಂದಿಗೂ ಸಾಮಾನ್ಯ ಕಸದ ಬುಟ್ಟಿಗೆ ಅಥವಾ ಚರಂಡಿಗೆ ಹಾಕಬೇಡಿ.',
      startScanCta: 'AI ಸ್ಕ್ಯಾನರ್ ತೆರೆಯಿರಿ',
      openMapCta: 'ನಕ್ಷೆ ತೆರೆಯಿರಿ',
      openGuideCta: 'ಮಾರ್ಗದರ್ಶಿ ಓದಿ',
    },
    scanner: {
      title: 'AI ತ್ಯಾಜ್ಯ ಚಿತ್ರ ಗುರುತಿಸುವಿಕೆ',
      subtitle: 'ತ್ಯಾಜ್ಯದ ಫೋಟೋ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ ಅಥವಾ ತೆಗೆಯಿರಿ. ಹೆಸರು ಟೈಪ್ ಮಾಡುವ ಅಗತ್ಯವಿಲ್ಲ.',
      dropHint: 'ತ್ಯಾಜ್ಯದ ಸ್ಪಷ್ಟ ಫೋಟೋವನ್ನು ಇಲ್ಲಿ ಎಳೆಯಿರಿ ಅಥವಾ ಕೆಳಗಿನ ಬಟನ್ ಬಳಸಿ.',
      uploadBtn: 'ಫೋಟೋ ಅಪ್‌ಲೋಡ್',
      cameraBtn: 'ಕ್ಯಾಮೆರಾ ಬಳಸಿ',
      analyzeBtn: 'ತ್ಯಾಜ್ಯ ಗುರುತಿಸಿ',
      analyzing: 'ಚಿತ್ರವನ್ನು ವಿಶ್ಲೇಷಿಸಲಾಗುತ್ತಿದೆ...',
      retakeBtn: 'ಬೇರೆ ಫೋಟೋ ಆರಿಸಿ',
      fileHint: 'JPEG, PNG, WebP (ಗರಿಷ್ಠ 5 MB).',
      unclearTitle: 'ಚಿತ್ರವು ಸ್ಪಷ್ಟವಾಗಿಲ್ಲ',
      uploadAnother: 'ಸ್ಪಷ್ಟವಾದ ಫೋಟೋ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ',
      itemLabel: 'ಗುರುತಿಸಿದ ವಸ್ತು',
      materialLabel: 'ವಸ್ತು / ಪದಾರ್ಥ',
      categoryLabel: 'ವರ್ಗ',
      confidenceLabel: 'ವಿಶ್ವಾಸಾರ್ಹತೆ',
      recyclabilityLabel: 'ಮರುಬಳಕೆ ಸ್ಥಿತಿ',
      binLabel: 'ಸೂಕ್ತ ಡಸ್ಟ್‌ಬಿನ್',
      segregationTitle: 'ವಿಂಗಡಣಾ ವಿಧಾನ',
      disposalTitle: 'ಸುರಕ್ಷಿತ ವಿಲೇವಾರಿ ಹಂತಗಳು',
      recyclingTitle: 'ಮರುಬಳಕೆ ಸಾಧ್ಯತೆಗಳು',
      reuseTitle: 'ಪುನರ್ಬಳಕೆ ಸಲಹೆಗಳು',
      compostingTitle: 'ಗೊಬ್ಬರ ತಯಾರಿಕೆ ಸೂಚನೆಗಳು',
      safetyTitle: 'ಸುರಕ್ಷತಾ ಮುನ್ನೆಚ್ಚರಿಕೆಗಳು',
      localTitle: 'ಸ್ಥಳೀಯ ವಿಲೇವಾರಿ ಶಿಫಾರಸು',
      findCentresBtn: 'ಹತ್ತಿರದ ಕೇಂದ್ರಗಳನ್ನು ಹುಡುಕಿ',
      askChatbotBtn: 'EcoBot ಗೆ ಪ್ರಶ್ನೆ ಕೇಳಿ',
      savedNote: 'ನಿಮ್ಮ ಗುರುತಿಸುವಿಕೆ ಇತಿಹಾಸದಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ.',
      notSavedNote: 'ವಿಶ್ಲೇಷಣೆ ಪೂರ್ಣಗೊಂಡಿದೆ. ಇತಿಹಾಸ ಉಳಿಸಲು Google ಮೂಲಕ ಸೈನ್ ಇನ್ ಮಾಡಿ.',
      noImageError: 'ದಯವಿಟ್ಟು ಮೊದಲು ಫೋಟೋ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ.',
    },
    assistant: {
      title: 'ಸ್ಮಾರ್ಟ್ ವಿಲೇವಾರಿ ಸಹಾಯಕ',
      subtitle: '11 ತ್ಯಾಜ್ಯ ವರ್ಗಗಳ ಮಾರ್ಗದರ್ಶಿಯನ್ನು ಓದಿ ಅಥವಾ EcoBot AI ಚಾಟ್‌ಬಾಟ್‌ನಲ್ಲಿ ಪ್ರಶ್ನೆಗಳನ್ನು ಕೇಳಿ.',
      guidesTab: 'ವಿಲೇವಾರಿ ಮಾರ್ಗದರ್ಶಿ',
      chatTab: 'AI ಚಾಟ್‌ಬಾಟ್',
      binLabel: 'ಡಸ್ಟ್‌ಬಿನ್ / ಕೇಂದ್ರ',
      instructionsLabel: 'ವಿಂಗಡಣೆ ಮತ್ತು ವಿಲೇವಾರಿ',
      reuseLabel: 'ಪುನರ್ಬಳಕೆ ಸಲಹೆಗಳು',
      compostLabel: 'ಗೊಬ್ಬರ ತಯಾರಿಕೆ',
      safetyLabel: 'ಸುರಕ್ಷತಾ ನಿಯಮಗಳು',
      referenceTag: 'ಉಲ್ಲೇಖ ಮಾರ್ಗದರ್ಶಿ',
      verifiedTag: 'ಆಡಳಿತ ನವೀಕರಿಸಿದೆ',
      chatPlaceholder: 'ಗೊಬ್ಬರ ತಯಾರಿಕೆ, ಪ್ಲಾಸ್ಟಿಕ್ ಮರುಬಳಕೆ, ಬ್ಯಾಟರಿ ಸುರಕ್ಷತೆ ಬಗ್ಗೆ ಕೇಳಿ...',
      sendBtn: 'ಕಳುಹಿಸಿ',
      chatEmptyTitle: 'ತ್ಯಾಜ್ಯ ಮತ್ತು ಮರುಬಳಕೆ ಬಗ್ಗೆ ಏನಾದರೂ ಕೇಳಿ',
      chatEmptySubtitle: 'ಮನೆ ಗೊಬ್ಬರ, ಇ-ತ್ಯಾಜ್ಯ ಮತ್ತು ಪರಿಸರ ಸಂರಕ್ಷಣೆ ಬಗ್ಗೆ ತಕ್ಷಣ ಉತ್ತರ ಪಡೆಯಿರಿ.',
      quickPrompts: [
        'ಅಪಾರ್ಟ್‌ಮೆಂಟ್‌ನಲ್ಲಿ ಮನೆ ಗೊಬ್ಬರ ತಯಾರಿಸುವುದು ಹೇಗೆ?',
        'ಬಳಸಿದ ಲಿಥಿಯಂ ಬ್ಯಾಟರಿಗಳನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ವಿಲೇವಾರಿ ಮಾಡುವುದು ಹೇಗೆ?',
        'ಯಾವ ಪ್ಲಾಸ್ಟಿಕ್‌ಗಳನ್ನು ಮರುಬಳಕೆ ಮಾಡಬಹುದು?',
        'ಅವಧಿ ಮೀರಿದ ಔಷಧಿಗಳನ್ನು ಏನು ಮಾಡಬೇಕು?',
      ],
    },
    centres: {
      title: 'ಹತ್ತಿರದ ಮರುಬಳಕೆ ಕೇಂದ್ರಗಳು',
      subtitle: 'ಸಂಗ್ರಹಣಾ ಕೇಂದ್ರಗಳು, ಕಾಂಪೋಸ್ಟ್ ಹಬ್‌ಗಳು ಮತ್ತು ಇ-ತ್ಯಾಜ್ಯ ಕೇಂದ್ರಗಳ OpenStreetMap ನಕ್ಷೆ.',
      allFilter: 'ಎಲ್ಲವೂ',
      verifiedOnly: 'ದೃಢೀಕರಿಸಿದವು ಮಾತ್ರ',
      sampleNotice: 'ಮಾದರಿ ಡೇಟಾ ಸೂಚನೆ: "Sample data" ಎಂದು ಗುರುತಿಸಲಾದ ಕೇಂದ್ರಗಳು ಉದಾಹರಣೆಗಳಾಗಿವೆ. ಭೇಟಿ ನೀಡುವ ಮೊದಲು ದೃಢೀಕರಿಸಿ.',
      verifiedLabel: 'ದೃಢೀಕರಿಸಿದ ಸ್ಥಳ',
      sampleLabel: 'ಮಾದರಿ ಡೇಟಾ',
      directionsBtn: 'ಮಾರ್ಗದರ್ಶನ',
      hoursLabel: 'ಸಮಯ',
      acceptsLabel: 'ಸ್ವೀಕರಿಸುವ ತ್ಯಾಜ್ಯ',
      locateMe: 'ನನ್ನ ಹತ್ತಿರ ತೋರಿಸಿ',
      noResults: 'ಆಯ್ಕೆ ಮಾಡಿದ ಫಿಲ್ಟರ್‌ಗೆ ಯಾವುದೇ ಕೇಂದ್ರಗಳಿಲ್ಲ.',
    },
    report: {
      title: 'ಅಕ್ರಮ ತ್ಯಾಜ್ಯ ಸುರಿಯುವಿಕೆಯನ್ನು ವರದಿ ಮಾಡಿ',
      subtitle: 'ಫೋಟೋ ಮತ್ತು ಸ್ಥಳದ ವಿವರಗಳೊಂದಿಗೆ ಪರಿಸರವನ್ನು ಸ್ವಚ್ಛವಾಗಿಡಲು ಸಹಾಯ ಮಾಡಿ.',
      locationLabel: 'ಸ್ಥಳ ಅಥವಾ ಗುರುತು',
      locationPlaceholder: 'ಉದಾ: 4ನೇ ಕ್ರಾಸ್ ಪಾರ್ಕ್ ಗೇಟ್ ಹತ್ತಿರ, ಇಂದಿರಾನಗರ',
      useGpsBtn: 'ಪ್ರಸ್ತುತ ಸ್ಥಳ ಬಳಸಿ',
      wasteTypeLabel: 'ತ್ಯಾಜ್ಯದ ಪ್ರಕಾರ',
      descLabel: 'ವಿವರಣೆ',
      descPlaceholder: 'ತ್ಯಾಜ್ಯದ ಪ್ರಮಾಣ, ಪ್ರಕಾರ ಮತ್ತು ಸುರಕ್ಷತಾ ಸಮಸ್ಯೆಯನ್ನು ವಿವರಿಸಿ...',
      photoLabel: 'ಫೋಟೋ ಪುರಾವೆ (ಐಚ್ಛಿಕ, ಗರಿಷ್ಠ 2.5 MB)',
      photoHint: 'JPEG, PNG, ಅಥವಾ WebP',
      nameLabel: 'ನಿಮ್ಮ ಹೆಸರು (ಐಚ್ಛಿಕ)',
      namePlaceholder: 'ಸ್ಥಳೀಯ ನಿವಾಸಿ',
      submitBtn: 'ವರದಿ ಸಲ್ಲಿಸಿ',
      submitting: 'ಸಲ್ಲಿಸಲಾಗುತ್ತಿದೆ...',
      successMsg: 'ನಿಮ್ಮ ವರದಿಯನ್ನು ಯಶಸ್ವಿಯಾಗಿ ದಾಖಲಿಸಲಾಗಿದೆ.',
      recentTitle: 'ಸಲ್ಲಿಸಿದ ವರದಿಗಳು',
      emptyTitle: 'ಇನ್ನೂ ಯಾವುದೇ ವರದಿಗಳಿಲ್ಲ',
      mongoNotice: 'ವರದಿ ಸಲ್ಲಿಸಲು ಮತ್ತು ಟ್ರ್ಯಾಕ್ ಮಾಡಲು Google ಮೂಲಕ ಸೈನ್ ಇನ್ ಮಾಡಿ.',
    },
    dashboard: {
      title: 'ನಿಮ್ಮ ಪರಿಸರ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
      subtitle: 'ನಿಮ್ಮ ನಿಜವಾದ ಸ್ಕ್ಯಾನ್ ಇತಿಹಾಸ ಮತ್ತು ವರದಿಗಳಿಂದ ಲೆಕ್ಕಹಾಕಿದ ಅಂಕಿಅಂಶಗಳು.',
      totalScans: 'ಗುರುತಿಸಿದ ವಸ್ತುಗಳು',
      recycledItems: 'ಮರುಬಳಕೆ',
      compostItems: 'ಗೊಬ್ಬರ ಯೋಗ್ಯ',
      co2Saved: 'ಅಂದಾಜು CO₂ ಉಳಿತಾಯ',
      weightDiverted: 'ಅಂದಾಜು ತೂಕ',
      reportsFiled: 'ವರದಿಗಳು',
      categoryChartTitle: 'ಗುರುತಿಸಿದ ತ್ಯಾಜ್ಯ ವರ್ಗಗಳು',
      recentActivityTitle: 'ಇತ್ತೀಚಿನ ಚಟುವಟಿಕೆ',
      recentReportsTitle: 'ನಿಮ್ಮ ಇತ್ತೀಚಿನ ವರದಿಗಳು',
      emptyScansTitle: 'ಇನ್ನೂ ಯಾವುದೇ ಸ್ಕ್ಯಾನ್‌ಗಳಿಲ್ಲ',
      emptyScansSubtitle: 'ನಿಮ್ಮ ಮೊದಲ ತ್ಯಾಜ್ಯ ವಸ್ತುವನ್ನು ಸ್ಕ್ಯಾನ್ ಮಾಡಿ ಆರಂಭಿಸಿ.',
      signInPrompt: 'ನಿಮ್ಮ ಉಳಿಸಿದ ಇತಿಹಾಸವನ್ನು ನೋಡಲು ಸೈನ್ ಇನ್ ಮಾಡಿ.',
      mongoRequiredNote: 'ನಿಮ್ಮ ವೈಯಕ್ತಿಕ ಇತಿಹಾಸ ನೋಡಲು Google ಮೂಲಕ ಸೈನ್ ಇನ್ ಮಾಡಿ.',
    },
    admin: {
      title: 'ಆಡಳಿತ ಕನ್ಸೋಲ್',
      subtitle: 'ಬಳಕೆದಾರರು, ತ್ಯಾಜ್ಯ ಇತಿಹಾಸ, ಮರುಬಳಕೆ ಕೇಂದ್ರಗಳು ಮತ್ತು ಅಕ್ರಮ ತ್ಯಾಜ್ಯ ವರದಿಗಳನ್ನು ನಿರ್ವಹಿಸಿ.',
      overviewTab: 'ಸಾರಾಂಶ',
      usersTab: 'ಬಳಕೆದಾರರು',
      scansTab: 'ಸ್ಕ್ಯಾನ್ ಇತಿಹಾಸ',
      centresTab: 'ಕೇಂದ್ರಗಳು',
      guidesTab: 'ಮಾರ್ಗದರ್ಶಿಗಳು',
      reportsTab: 'ವರದಿಗಳು',
      addCentreBtn: 'ಕೇಂದ್ರ ಸೇರಿಸಿ',
      saveGuideBtn: 'ಉಳಿಸಿ',
      updateStatusBtn: 'ನವೀಕರಿಸಿ',
      totalUsers: 'ಬಳಕೆದಾರರು',
      totalScans: 'ಒಟ್ಟು ಸ್ಕ್ಯಾನ್‌ಗಳು',
      pendingReports: 'ಬಾಕಿ ವರದಿಗಳು',
      verifiedCentres: 'ದೃಢೀಕರಿಸಿದ ಕೇಂದ್ರಗಳು',
      deleteBtn: 'ಅಳಿಸಿ',
    },
    auth: {
      signInTitle: 'EcoBot AI ಗೆ ಸೈನ್ ಇನ್',
      registerTitle: 'ಹೊಸ ಖಾತೆ ತೆರೆಯಿರಿ',
      adminTitle: 'ಆಡಳಿತ ಪ್ರವೇಶ',
      nameLabel: 'ಪೂರ್ಣ ಹೆಸರು',
      emailLabel: 'ಇಮೇಲ್ ವಿಳಾಸ',
      passwordLabel: 'ಪಾಸ್‌ವರ್ಡ್',
      passcodeLabel: 'ಆಡಳಿತ ಪಾಸ್‌ಕೋಡ್',
      submitSignIn: 'ಸೈನ್ ಇನ್',
      submitRegister: 'ಖಾತೆ ರಚಿಸಿ',
      submitAdminClaim: 'ಮೊದಲ ಆಡಳಿತ ಖಾತೆ ರಚಿಸಿ',
      submitPasscode: 'ಪ್ರವೇಶಿಸಿ',
      switchToRegister: 'ಹೊಸ ಬಳಕೆದಾರರೇ? ಖಾತೆ ರಚಿಸಿ',
      switchToSignIn: 'ಈಗಾಗಲೇ ಖಾತೆ ಇದೆಯೇ? ಸೈನ್ ಇನ್',
      switchToAdmin: 'ಆಡಳಿತ ಪ್ರವೇಶ',
      mongoMissingWarning: 'ಖಾತೆಗಳು ಮತ್ತು ಇತಿಹಾಸಕ್ಕಾಗಿ Google ಮೂಲಕ ಸೈನ್ ಇನ್ ಮಾಡಿ.',
      adminClaimHint: 'ವರದಿಗಳು, ಮಾರ್ಗದರ್ಶಿಗಳು ಮತ್ತು ಕೇಂದ್ರಗಳನ್ನು ನಿರ್ವಹಿಸಲು ಅಧಿಕೃತ ಆಡಳಿತ Google ಖಾತೆಯೊಂದಿಗೆ ಸೈನ್ ಇನ್ ಮಾಡಿ.',
      close: 'ಮುಚ್ಚಿ',
    },
    setup: {
      mongoTitle: 'ಕ್ಲೌಡ್ ಡೇಟಾಬೇಸ್ ಸಿದ್ಧವಾಗಿದೆ',
      mongoBody: 'ನಿಮ್ಮ ಅಪ್ಲಿಕೇಶನ್ Firebase Cloud Firestore ಗೆ ಸಂಪರ್ಕಗೊಂಡಿದೆ. ಡೇಟಾ ಉಳಿಸಲು Google ಮೂಲಕ ಸೈನ್ ಇನ್ ಮಾಡಿ.',
      geminiTitle: 'Gemini API ಸೆಟಪ್ ಅಗತ್ಯ',
      geminiBody: 'GEMINI_API_KEY ಲಭ್ಯವಿಲ್ಲ. AI ಚಿತ್ರ ಗುರುತಿಸುವಿಕೆಗಾಗಿ Settings > Secrets ನಲ್ಲಿ ಕಾನ್ಫಿಗರ್ ಮಾಡಿ.',
    },
    footer: {
      copyright: 'EcoBot AI · ಸ್ಮಾರ್ಟ್ ತ್ಯಾಜ್ಯ ನಿರ್ವಹಣಾ ಸಹಾಯಕ',
      note: 'ಪರಿಸರ ಉಳಿತಾಯದ ಅಂಕಿಅಂಶಗಳು ಅಂದಾಜು ಮೌಲ್ಯಗಳಾಗಿವೆ. ಅಪಾಯಕಾರಿ ತ್ಯಾಜ್ಯಕ್ಕೆ ಸ್ಥಳೀಯ ನಿಯಮಗಳನ್ನು ಪಾಲಿಸಿ.',
    },
  },
  hi: {
    brand: 'EcoBot AI',
    nav: {
      home: 'होम',
      scanner: 'पहचानें',
      assistant: 'सहायक',
      centres: 'केंद्र',
      report: 'रिपोर्ट',
      dashboard: 'डैशबोर्ड',
      admin: 'एडमिन',
      signIn: 'साइन इन',
      signOut: 'साइन आउट',
    },
    hero: {
      kicker: 'स्मार्ट कचरा प्रबंधन सहायक',
      title: 'किसी भी कचरे की फोटो लें। पहली बार में सही छँटाई करें।',
      subtitle:
        'नाम टाइप करने की ज़रूरत नहीं—फोटो से ही कचरा पहचानें और हिंदी, अंग्रेज़ी और कन्नड़ में सुरक्षित निपटान, रीसाइक्लिंग और खाद बनाने की जानकारी पाएँ।',
      primaryCta: 'कचरा स्कैन करें',
      secondaryCta: 'निपटान गाइड देखें',
      metric1Label: 'समर्थित कचरा श्रेणियाँ',
      metric1Value: '11',
      metric2Label: 'भाषाएँ',
      metric2Value: '3',
      metric3Label: 'फोटो इनपुट',
      metric3Value: 'टाइप नहीं',
      metric4Label: 'सुरक्षा नियम',
      metric4Value: 'अंतर्निहित',
    },
    landing: {
      featuresTitle: 'रोज़मर्रा की स्वच्छ छँटाई के लिए सभी ज़रूरी उपकरण',
      featuresSubtitle: 'फोटो स्कैन से लेकर नज़दीकी रीसाइक्लिंग केंद्र खोजने और अवैध कचरे की रिपोर्ट करने तक।',
      feat1Title: '01. फोटो आधारित कचरा पहचान',
      feat1Desc: 'कैमरे से फोटो अपलोड करें। AI वस्तु का नाम, सामग्री, सटीकता स्तर और सही डस्टबिन बिना टाइप किए बताता है।',
      feat2Title: '02. सुरक्षित निपटान और खाद मार्गदर्शन',
      feat2Desc: 'पुनः उपयोग के सुझाव, गीले कचरे से खाद और बैटरी, रसायन व मेडिकल कचरे के लिए सख्त सुरक्षा निर्देश।',
      feat3Title: '03. नज़दीकी रीसाइक्लिंग केंद्र मैप',
      feat3Desc: 'OpenStreetMap पर सत्यापित केंद्र और सैंपल केंद्र स्पष्ट रूप से अलग दिखाए जाते हैं।',
      feat4Title: '04. अवैध कचरा रिपोर्टिंग',
      feat4Desc: 'फोटो, स्थान और विवरण के साथ रिपोर्ट दर्ज करें और समीक्षा की स्थिति देखें।',
      categoriesTitle: 'ग्यारह प्रमुख कचरा श्रेणियाँ',
      categoriesSubtitle: 'पूर्ण छँटाई, पुनः उपयोग और सुरक्षा निर्देश देखने के लिए किसी भी श्रेणी को चुनें।',
      safetyNoteTitle: 'खतरनाक और मेडिकल कचरे के लिए विशेष सुरक्षा',
      safetyNoteDesc: 'बैटरी, केमिकल, ई-कचरा और एक्सपायर दवाइयों को कभी भी सामान्य कूड़ेदान या नाली में न फेंकें।',
      startScanCta: 'AI स्कैनर खोलें',
      openMapCta: 'रीसाइक्लिंग मैप खोलें',
      openGuideCta: 'गाइड पढ़ें',
    },
    scanner: {
      title: 'AI कचरा छवि पहचान',
      subtitle: 'कचरे की फोटो अपलोड करें या खींचें। नाम लिखने की ज़रूरत नहीं है।',
      dropHint: 'साफ़ फोटो यहाँ ड्रैग करें या नीचे दिए बटन का उपयोग करें।',
      uploadBtn: 'फोटो अपलोड करें',
      cameraBtn: 'कैमरा खोलें',
      analyzeBtn: 'कचरा पहचानें',
      analyzing: 'फोटो का विश्लेषण हो रहा है...',
      retakeBtn: 'दूसरी फोटो चुनें',
      fileHint: 'JPEG, PNG, WebP (अधिकतम 5 MB)।',
      unclearTitle: 'फोटो स्पष्ट नहीं है',
      uploadAnother: 'साफ़ फोटो अपलोड करें',
      itemLabel: 'पहचानी गई वस्तु',
      materialLabel: 'सामग्री',
      categoryLabel: 'श्रेणी',
      confidenceLabel: 'सटीकता',
      recyclabilityLabel: 'रीसाइक्लिंग स्थिति',
      binLabel: 'सही डस्टबिन',
      segregationTitle: 'छँटाई विधि',
      disposalTitle: 'सुरक्षित निपटान के चरण',
      recyclingTitle: 'रीसाइक्लिंग संभावनाएँ',
      reuseTitle: 'पुनः उपयोग के विचार',
      compostingTitle: 'खाद बनाने की जानकारी',
      safetyTitle: 'सुरक्षा सावधानियाँ',
      localTitle: 'स्थानीय निपटान सुझाव',
      findCentresBtn: 'नज़दीकी केंद्र खोजें',
      askChatbotBtn: 'EcoBot से पूछें',
      savedNote: 'आपके पहचान इतिहास में सहेजा गया।',
      notSavedNote: 'विश्लेषण पूरा हुआ। इतिहास सहेजने के लिए Google से साइन इन करें।',
      noImageError: 'कृपया पहले एक फोटो अपलोड करें।',
    },
    assistant: {
      title: 'स्मार्ट निपटान सहायक',
      subtitle: '11 श्रेणियों की गाइड पढ़ें या EcoBot AI से रीसाइक्लिंग और खाद के बारे में पूछें।',
      guidesTab: 'निपटान गाइड',
      chatTab: 'AI चैटबॉट',
      binLabel: 'डस्टबिन / केंद्र',
      instructionsLabel: 'छँटाई और निपटान चरण',
      reuseLabel: 'पुनः उपयोग',
      compostLabel: 'खाद निर्देश',
      safetyLabel: 'सुरक्षा नियम',
      referenceTag: 'संदर्भ गाइड',
      verifiedTag: 'एडमिन द्वारा अद्यतन',
      chatPlaceholder: 'कम्पोस्टिंग, प्लास्टिक रीसाइक्लिंग, बैटरी सुरक्षा के बारे में पूछें...',
      sendBtn: 'भेजें',
      chatEmptyTitle: 'कचरा प्रबंधन और पर्यावरण पर कुछ भी पूछें',
      chatEmptySubtitle: 'घरेलू खाद, ई-कचरा और प्रदूषण कम करने के व्यावहारिक उपाय जानें।',
      quickPrompts: [
        'घर में खाद बनाना कैसे शुरू करें?',
        'फूली हुई लिथियम बैटरी को सुरक्षित तरीके से कैसे निपटाएँ?',
        'कौन-से प्लास्टिक रीसायकल हो सकते हैं?',
        'एक्सपायर दवाइयों का क्या करना चाहिए?',
      ],
    },
    centres: {
      title: 'नज़दीकी रीसाइक्लिंग केंद्र',
      subtitle: 'सत्यापित और सैंपल संग्रह केंद्रों का इंटरैक्टिव OpenStreetMap।',
      allFilter: 'सभी',
      verifiedOnly: 'केवल सत्यापित',
      sampleNotice: 'सैंपल डेटा सूचना: "Sample data" चिह्नित स्थान उदाहरण के लिए हैं। जाने से पहले समय की पुष्टि करें।',
      verifiedLabel: 'सत्यापित स्थान',
      sampleLabel: 'सैंपल डेटा',
      directionsBtn: 'दिशा-निर्देश',
      hoursLabel: 'समय',
      acceptsLabel: 'स्वीकृत कचरा',
      locateMe: 'मेरे पास दिखाएँ',
      noResults: 'चुने गए फ़िल्टर से कोई केंद्र नहीं मिला।',
    },
    report: {
      title: 'अवैध कचरे की रिपोर्ट करें',
      subtitle: 'फोटो और स्थान विवरण के साथ अपने क्षेत्र को स्वच्छ रखने में मदद करें।',
      locationLabel: 'स्थान या पहचान चिह्न',
      locationPlaceholder: 'जैसे: चौथे क्रॉस पार्क गेट के पास',
      useGpsBtn: 'वर्तमान स्थान लें',
      wasteTypeLabel: 'कचरे का प्रकार',
      descLabel: 'विवरण',
      descPlaceholder: 'कचरे की मात्रा, प्रकार और किसी भी खतरे का विवरण लिखें...',
      photoLabel: 'फोटो प्रमाण (वैकल्पिक, अधिकतम 2.5 MB)',
      photoHint: 'JPEG, PNG, या WebP',
      nameLabel: 'आपका नाम (वैकल्पिक)',
      namePlaceholder: 'स्थानीय नागरिक',
      submitBtn: 'रिपोर्ट भेजें',
      submitting: 'भेजा जा रहा है...',
      successMsg: 'आपकी रिपोर्ट दर्ज कर ली गई है।',
      recentTitle: 'दर्ज रिपोर्ट',
      emptyTitle: 'अभी तक कोई रिपोर्ट नहीं',
      mongoNotice: 'रिपोर्ट दर्ज करने और स्थिति देखने के लिए Google से साइन इन करें।',
    },
    dashboard: {
      title: 'आपका पर्यावरण डैशबोर्ड',
      subtitle: 'केवल आपके वास्तविक स्कैन और रिपोर्ट पर आधारित आँकड़े।',
      totalScans: 'पहचानी गई वस्तुएँ',
      recycledItems: 'रीसायकल योग्य',
      compostItems: 'खाद योग्य',
      co2Saved: 'अनुमानित CO₂ बचत',
      weightDiverted: 'अनुमानित वज़न',
      reportsFiled: 'रिपोर्ट',
      categoryChartTitle: 'पहचानी गई कचरा श्रेणियाँ',
      recentActivityTitle: 'हाल की गतिविधि',
      recentReportsTitle: 'आपकी हाल की रिपोर्ट',
      emptyScansTitle: 'अभी कोई सहेजा गया स्कैन नहीं',
      emptyScansSubtitle: 'योगदान ट्रैक करने के लिए अपनी पहली फोटो स्कैन करें।',
      signInPrompt: 'अपना इतिहास और प्रभाव देखने के लिए साइन इन करें।',
      mongoRequiredNote: 'अपना इतिहास और प्रभाव देखने के लिए Google से साइन इन करें।',
    },
    admin: {
      title: 'एडमिन कंसोल',
      subtitle: 'उपयोगकर्ताओं, स्कैन इतिहास, रीसाइक्लिंग केंद्रों और अवैध कचरा रिपोर्ट की समीक्षा करें।',
      overviewTab: 'सारांश',
      usersTab: 'उपयोगकर्ता',
      scansTab: 'स्कैन इतिहास',
      centresTab: 'केंद्र',
      guidesTab: 'गाइड',
      reportsTab: 'रिपोर्ट',
      addCentreBtn: 'केंद्र जोड़ें',
      saveGuideBtn: 'गाइड सहेजें',
      updateStatusBtn: 'अपडेट करें',
      totalUsers: 'उपयोगकर्ता',
      totalScans: 'कुल स्कैन',
      pendingReports: 'लंबित रिपोर्ट',
      verifiedCentres: 'सत्यापित केंद्र',
      deleteBtn: 'हटाएँ',
    },
    auth: {
      signInTitle: 'EcoBot AI में साइन इन करें',
      registerTitle: 'नया खाता बनाएँ',
      adminTitle: 'एडमिन लॉगिन',
      nameLabel: 'पूरा नाम',
      emailLabel: 'ईमेल पता',
      passwordLabel: 'पासवर्ड',
      passcodeLabel: 'एडमिन पासकोड',
      submitSignIn: 'साइन इन',
      submitRegister: 'खाता बनाएँ',
      submitAdminClaim: 'पहला एडमिन खाता बनाएँ',
      submitPasscode: 'प्रवेश करें',
      switchToRegister: 'नए हैं? खाता बनाएँ',
      switchToSignIn: 'पहले से खाता है? साइन इन',
      switchToAdmin: 'एडमिन लॉगिन',
      mongoMissingWarning: 'खाते और इतिहास के लिए Google से साइन इन करें।',
      adminClaimHint: 'रिपोर्ट, गाइड और केंद्रों का प्रबंधन करने के लिए अधिकृत एडमिन Google खाते से साइन इन करें।',
      close: 'बंद करें',
    },
    setup: {
      mongoTitle: 'क्लाउड डेटाबेस तैयार है',
      mongoBody: 'आपका ऐप Firebase Cloud Firestore से जुड़ा है। डेटा सहेजने के लिए Google से साइन इन करें।',
      geminiTitle: 'Gemini API सेटअप आवश्यक',
      geminiBody: 'GEMINI_API_KEY अभी सेट नहीं है। AI पहचान और चैट के लिए Settings > Secrets में जोड़ें।',
    },
    footer: {
      copyright: 'EcoBot AI · स्मार्ट कचरा प्रबंधन सहायक',
      note: 'पर्यावरण बचत आँकड़े अनुमानित हैं। खतरनाक और मेडिकल कचरे के लिए स्थानीय नियमों का पालन करें।',
    },
  },
};
