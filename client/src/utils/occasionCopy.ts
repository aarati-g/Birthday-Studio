import type { Occasion, Relationship, SurpriseLanguage } from '../types/api';

export type FinaleEffectType = 'confetti' | 'hearts' | 'petals' | 'sparkles';

export interface OccasionCopy {
  badgeLabel: string;
  welcomeEyebrow: string;
  celebrationCaption: string;
  messageBadge: string;
  finaleHeading: string;
  finaleMessage: string;
  finaleEffect: FinaleEffectType;
  finaleEffectButtonLabel: string;
}

export interface ExperienceStrings {
  openSurpriseBtn: string;
  welcomeHint: string;
  scrollHint: string;
  navForPrefix: string;
  chapters: {
    intro: string;
    photos: string;
    timeline: string;
    jokes: string;
    quiz: string;
    song: string;
    message: string;
    secret: string;
    finale: string;
  };
  photosBadge: string;
  photosHeading: string;
  startSlideshow: string;
  timelineBadge: string;
  timelineHeading: string;
  jokesBadge: string;
  jokesHeading: string;
  quizBadge: string;
  quizHeading: string;
  memoriesUnlocked: (count: number, total: number) => string;
  hintPrefix: string;
  answerLabel: string;
  defaultQuizAnswer: string;
  revealAnswerBtn: string;
  unlockedPill: string;
  songBadge: string;
  songDefaultTitle: string;
  songByPrefix: string;
  playSongBtn: string;
  hidePlayerBtn: string;
  openSpotifyBtn: string;
  openYoutubeBtn: string;
  listenExternalBtn: string;
  songInvalidMsg: string;
  songFallbackHint: (providerLabel: string) => string;
  dearPrefix: (name: string) => string;
  secretDefaultPrompt: string;
  secretEnvelopeHint: (name: string) => string;
  openSecretBtn: string;
  secretLetterBadge: (name: string) => string;
  secretHeading: string;
  replayBtn: string;
}

const OCCASION_LABELS_HI: Record<Occasion, string> = {
  'Just Because': 'बस यूँ ही ख़ास',
  Birthday: 'जन्मदिन',
  Anniversary: 'सालगिरह',
  'Thank You': 'दिल से धन्यवाद',
  Friendship: 'दोस्ती',
  Appreciation: 'सराहना और प्यार',
  Congratulations: 'बधाई हो',
  Proposal: 'दिल की बात',
  'Family Love': 'परिवार का प्यार',
  'Special Memories': 'ख़ास यादें',
  Festival: 'त्योहार की शुभकामनाएं',
  'Custom Occasion': 'ख़ास अवसर',
};

export function getOccasionBadgeLabel(
  occasion: Occasion,
  customOccasion?: string | null,
  language: SurpriseLanguage = 'en'
): string {
  if (occasion === 'Custom Occasion' && customOccasion?.trim()) {
    return customOccasion.trim();
  }
  if (language === 'hi') {
    return OCCASION_LABELS_HI[occasion] ?? occasion;
  }
  return occasion;
}

export function getExperienceStrings(language: SurpriseLanguage = 'en'): ExperienceStrings {
  if (language === 'hi') {
    return {
      openSurpriseBtn: 'अपना सरप्राइज़ खोलें',
      welcomeHint: 'आराम से देखिए — हर हिस्से में एक प्यारी याद छिपी है',
      scrollHint: 'नीचे स्क्रॉल करें और आपके लिए संजोई हर ख़ास याद को महसूस करें।',
      navForPrefix: 'के लिए:',
      chapters: {
        intro: 'परिचय',
        photos: 'तस्वीरें',
        timeline: 'यादों का सफ़र',
        jokes: 'मज़ेदार किस्से',
        quiz: 'ख़ास बातें',
        song: 'हमारा गाना',
        message: 'दिल की बात',
        secret: 'सीक्रेट लेटर',
        finale: 'आख़िरी सरप्राइज़',
      },
      photosBadge: 'तस्वीरों की यादें',
      photosHeading: 'यादगार तस्वीरें',
      startSlideshow: 'स्लाइडशो चलाएं',
      timelineBadge: 'यादों की टाइमलाइन',
      timelineHeading: 'साथ बिताए ख़ास पल',
      jokesBadge: 'हँसी और मज़ाक',
      jokesHeading: 'वो बातें जिन पर सिर्फ़ हम हंसते हैं',
      quizBadge: 'ख़ास बातें और सवाल',
      quizHeading: 'आपको कितना याद है?',
      memoriesUnlocked: (count, total) => `${total} में से ${count} यादें खुलीं`,
      hintPrefix: 'संकेत:',
      answerLabel: 'जवाब',
      defaultQuizAnswer: 'हमेशा सबसे प्यारी याद!',
      revealAnswerBtn: 'जवाब देखें',
      unlockedPill: 'जवाब खुला!',
      songBadge: 'ख़ास गाना',
      songDefaultTitle: 'आपके नाम एक गाना',
      songByPrefix: 'कलाकार:',
      playSongBtn: 'गाना चलाएं',
      hidePlayerBtn: 'प्लेयर छुपाएं',
      openSpotifyBtn: 'Spotify पर सुनें',
      openYoutubeBtn: 'YouTube पर सुनें',
      listenExternalBtn: 'गाना सुनें',
      songInvalidMsg: 'दिया गया म्यूज़िक लिंक अभी लोड नहीं हो सका।',
      songFallbackHint: (provider) =>
        `अगर प्लेयर यहाँ नहीं चल रहा है, तो ऊपर दिए बटन से सीधे ${provider} पर सुन सकते हैं।`,
      dearPrefix: (name) => `प्रिय ${name},`,
      secretDefaultPrompt: 'आख़िर में एक ख़ास बात, सिर्फ़ आपके लिए...',
      secretEnvelopeHint: (name) => `${name} के लिए प्यार से बंद किया गया ख़त। पढ़ने के लिए नीचे क्लिक करें।`,
      openSecretBtn: 'सीक्रेट लेटर खोलें',
      secretLetterBadge: (name) => `${name} के लिए सीक्रेट लेटर`,
      secretHeading: 'एक आख़िरी बात...',
      replayBtn: 'फिर से देखें',
    };
  }

  return {
    openSurpriseBtn: 'Open Your Surprise',
    welcomeHint: 'Take your time — every chapter holds a memory',
    scrollHint: 'Scroll down to unwrap each memory made just for you.',
    navForPrefix: 'For',
    chapters: {
      intro: 'Intro',
      photos: 'Photos',
      timeline: 'Timeline',
      jokes: 'Inside Jokes',
      quiz: 'Facts & Quiz',
      song: 'Song',
      message: 'Message',
      secret: 'Secret Letter',
      finale: 'Finale',
    },
    photosBadge: 'Photo Memories',
    photosHeading: 'Snapshots Worth Keeping',
    startSlideshow: 'Start Slideshow',
    timelineBadge: 'Our Timeline',
    timelineHeading: 'Moments Along the Way',
    jokesBadge: 'Inside Jokes',
    jokesHeading: 'Things Only We Laugh About',
    quizBadge: 'Special Facts & Quiz',
    quizHeading: 'How Well Do You Remember?',
    memoriesUnlocked: (count, total) =>
      `${count} of ${total} ${total === 1 ? 'memory' : 'memories'} unlocked`,
    hintPrefix: 'Hint:',
    answerLabel: 'Answer',
    defaultQuizAnswer: 'Always a favorite memory!',
    revealAnswerBtn: 'Reveal Answer',
    unlockedPill: 'Unlocked!',
    songBadge: 'Dedicated Soundtrack',
    songDefaultTitle: 'Your Dedicated Song',
    songByPrefix: 'by',
    playSongBtn: 'Play Song',
    hidePlayerBtn: 'Hide Player',
    openSpotifyBtn: 'Open in Spotify',
    openYoutubeBtn: 'Open on YouTube',
    listenExternalBtn: 'Listen to Track',
    songInvalidMsg: 'The music link provided for this song could not be loaded.',
    songFallbackHint: (provider) =>
      `Trouble playing inside the embed? Use the ${provider} button above to listen directly.`,
    dearPrefix: (name) => `Dear ${name},`,
    secretDefaultPrompt: 'One last thing, just for you...',
    secretEnvelopeHint: (name) => `Sealed with love for ${name}. Click below to open.`,
    openSecretBtn: 'Open Secret Letter',
    secretLetterBadge: (name) => `Secret Letter for ${name}`,
    secretHeading: 'One Last Thing...',
    replayBtn: 'Replay Surprise',
  };
}

export function getOccasionCopy(params: {
  occasion: Occasion;
  customOccasion?: string | null;
  recipientName: string;
  relationship: Relationship;
  language?: SurpriseLanguage;
  finalMessage?: string | null;
}): OccasionCopy {
  const {
    occasion,
    customOccasion,
    recipientName,
    relationship,
    language = 'en',
    finalMessage,
  } = params;
  const badgeLabel = getOccasionBadgeLabel(occasion, customOccasion, language);
  const customFinal = finalMessage?.trim();

  if (language === 'hi') {
    if (occasion === 'Birthday') {
      return {
        badgeLabel,
        welcomeEyebrow: 'प्यार से सजा जन्मदिन का एक ख़ास तोहफ़ा, सिर्फ़ आपके लिए',
        celebrationCaption: `जन्मदिन मुबारक हो, ${recipientName}! 🎂`,
        messageBadge: 'जन्मदिन का संदेश',
        finaleHeading: `जन्मदिन की ढेरों शुभकामनाएं, ${recipientName}! 🎂❤️`,
        finaleMessage:
          customFinal ||
          'आप ज़िंदगी की सारी खुशियों के हकदार हैं। हर मुस्कान, हर याद और आने वाला हर साल बेहद ख़ास हो। 🎂❤️✨',
        finaleEffect: 'confetti',
        finaleEffectButtonLabel: 'और जश्न मनाएं! 🎉',
      };
    }

    if (occasion === 'Anniversary') {
      return {
        badgeLabel,
        welcomeEyebrow: 'साथ बिताए हर ख़ूबसूरत लम्हे का जश्न, सिर्फ़ आपके नाम',
        celebrationCaption: `हैप्पी एनिवर्सरी, ${recipientName}! ❤️`,
        messageBadge: 'प्यार भरा संदेश',
        finaleHeading: `हमारे ख़ूबसूरत सफ़र के नाम, ${recipientName} ❤️`,
        finaleMessage:
          customFinal ||
          'हमने साथ मिलकर जितनी भी यादें बनाई हैं और जो ख़ूबसूरत पल अभी आने बाकी हैं — यह सब हमारे प्यार के नाम। ❤️✨',
        finaleEffect: 'hearts',
        finaleEffectButtonLabel: 'दिल से प्यार भेजें ❤️',
      };
    }

    if (occasion === 'Just Because') {
      return {
        badgeLabel,
        welcomeEyebrow:
          relationship === 'Parent'
            ? 'दिल से आभार और प्यार भरा एक छोटा-सा सरप्राइज़, सिर्फ़ आपके लिए'
            : 'बिना किसी वजह, बस आपके चेहरे पर मुस्कान लाने के लिए',
        celebrationCaption: `सिर्फ़ ${recipientName} के लिए ❤️`,
        messageBadge: 'दिल की बात',
        finaleHeading: `आप बेहद ख़ास हैं, ${recipientName} ✨`,
        finaleMessage:
          customFinal ||
          (relationship === 'Parent'
            ? 'हर चीज़ के लिए दिल से शुक्रिया। आप मेरे लिए क्या मायने रखते हैं, यह शब्दों में बयान करना नामुमकिन है। ❤️🌸'
            : 'कोई ख़ास दिन नहीं, कोई बड़ी वजह नहीं — बस याद दिलाना था कि आप मेरे लिए कितने ख़ास हैं। ❤️✨'),
        finaleEffect: 'petals',
        finaleEffectButtonLabel: 'और प्यार बिखेरें 🌸',
      };
    }

    if (occasion === 'Family Love' || relationship === 'Parent') {
      return {
        badgeLabel,
        welcomeEyebrow: 'दिल की गहराइयों से प्यार और सम्मान के साथ',
        celebrationCaption: `ढेर सारे प्यार के साथ, ${recipientName} 🌸`,
        messageBadge: 'परिवार का संदेश',
        finaleHeading: `हर चीज़ के लिए शुक्रिया, ${recipientName} ❤️`,
        finaleMessage:
          customFinal ||
          'हर मुश्किल और ख़ुशी में साथ खड़े रहने के लिए दिल से धन्यवाद। आप मेरे लिए सब कुछ हैं। ❤️🌸',
        finaleEffect: 'petals',
        finaleEffectButtonLabel: 'प्यार और दुआएं 🌸',
      };
    }

    if (occasion === 'Thank You' || occasion === 'Appreciation') {
      return {
        badgeLabel,
        welcomeEyebrow: 'दिल से आभार और धन्यवाद व्यक्त करने के लिए',
        celebrationCaption: `दिल से शुक्रिया, ${recipientName} 🌸`,
        messageBadge: 'आभार संदेश',
        finaleHeading: `आपका होना ही बहुत ख़ास है, ${recipientName} 🌸`,
        finaleMessage:
          customFinal ||
          'आज बस इतना कहना था कि जैसे आप हैं, वैसे ही बने रहने के लिए शुक्रिया। आपसे ज़िंदगी और ख़ूबसूरत बनती है। 🌸✨',
        finaleEffect: 'petals',
        finaleEffectButtonLabel: 'फूलों की बारिश 🌸',
      };
    }

    if (occasion === 'Friendship' || occasion === 'Special Memories') {
      return {
        badgeLabel,
        welcomeEyebrow: 'हमारी यारी और अनमोल यादों के नाम एक ख़ास तोहफ़ा',
        celebrationCaption: `${recipientName} के साथ मेरी पसंदीदा यादें 🫶`,
        messageBadge: 'दोस्ती के नाम',
        finaleHeading: `तुम्हारी दोस्ती सबसे अनमोल है, ${recipientName} 🫶`,
        finaleMessage:
          customFinal ||
          'तुम जैसे दोस्त के साथ ज़िंदगी थोड़ी ज़्यादा ख़ूबसूरत और बहुत ज़्यादा मज़ेदार हो जाती है। 🫶✨',
        finaleEffect: 'sparkles',
        finaleEffectButtonLabel: 'और चमक बिखेरें ✨',
      };
    }

    if (occasion === 'Congratulations') {
      return {
        badgeLabel,
        welcomeEyebrow: 'आपकी इस शानदार कामयाबी का जश्न मनाने के लिए',
        celebrationCaption: `हमें आप पर गर्व है, ${recipientName}! 🎉`,
        messageBadge: 'बधाई संदेश',
        finaleHeading: `ढेर सारी बधाइयाँ, ${recipientName}! 🎉`,
        finaleMessage:
          customFinal ||
          'आपकी मेहनत और लगन आपको यहाँ तक लाई है। इस पल का खुलकर जश्न मनाइए — आप इसके पूरे हकदार हैं! 🎉✨',
        finaleEffect: 'confetti',
        finaleEffectButtonLabel: 'और जश्न मनाएं! 🎉',
      };
    }

    if (occasion === 'Proposal') {
      return {
        badgeLabel,
        welcomeEyebrow: 'दिल में छिपे सबसे ख़ूबसूरत एहसास के नाम',
        celebrationCaption: `हमेशा के लिए, ${recipientName} ❤️`,
        messageBadge: 'दिल की गहराई से',
        finaleHeading: `कुछ एहसास अनकहे नहीं रह सकते, ${recipientName} ❤️`,
        finaleMessage:
          customFinal ||
          'हर याद हमें इस ख़ास पल तक लेकर आई है। ज़िंदगी को इतना ख़ूबसूरत बनाने के लिए शुक्रिया। ❤️✨',
        finaleEffect: 'hearts',
        finaleEffectButtonLabel: 'दिल से प्यार भेजें ❤️',
      };
    }

    return {
      badgeLabel,
      welcomeEyebrow: 'प्यार और अपनापन से सजा एक ख़ास सरप्राइज़, आपके लिए',
      celebrationCaption: `सिर्फ़ ${recipientName} के लिए ✨`,
      messageBadge: 'ख़ास संदेश',
      finaleHeading: `दिल से ढेर सारा प्यार, ${recipientName} ✨`,
      finaleMessage:
        customFinal ||
        'उम्मीद है इन यादों ने आपके चेहरे पर एक प्यारी-सी मुस्कान ला दी होगी। आप हमेशा ख़ास रहेंगे। ❤️✨',
      finaleEffect: 'sparkles',
      finaleEffectButtonLabel: 'और चमक बिखेरें ✨',
    };
  }

  // English defaults
  if (occasion === 'Birthday') {
    return {
      badgeLabel,
      welcomeEyebrow: 'A birthday keepsake made just for',
      celebrationCaption: `Happy Birthday, ${recipientName}!`,
      messageBadge: 'Birthday Note',
      finaleHeading: `Happy Birthday, ${recipientName}!`,
      finaleMessage:
        customFinal ||
        'Happy Birthday! You deserve all the happiness in the world. 🎂❤️',
      finaleEffect: 'confetti',
      finaleEffectButtonLabel: 'More Confetti! 🎉',
    };
  }

  if (occasion === 'Anniversary') {
    return {
      badgeLabel,
      welcomeEyebrow: 'Celebrating every chapter together with',
      celebrationCaption: `Happy Anniversary, ${recipientName}!`,
      messageBadge: 'Love Note',
      finaleHeading: `Here's to Us, ${recipientName}`,
      finaleMessage:
        customFinal ||
        "Here's to all the memories we've made and all the beautiful moments still waiting for us. ❤️",
      finaleEffect: 'hearts',
      finaleEffectButtonLabel: 'Send More Love ❤️',
    };
  }

  if (occasion === 'Just Because') {
    if (relationship === 'Parent') {
      return {
        badgeLabel,
        welcomeEyebrow: 'Made with endless love and gratitude for',
        celebrationCaption: `Thank You, ${recipientName}`,
        messageBadge: 'Personal Note',
        finaleHeading: `With All My Love, ${recipientName}`,
        finaleMessage:
          customFinal ||
          'Thank you for everything. No words will ever be enough to express how much you mean to me. ❤️',
        finaleEffect: 'petals',
        finaleEffectButtonLabel: 'Shower Petals 🌸',
      };
    }

    return {
      badgeLabel,
      welcomeEyebrow: 'A little something made just for',
      celebrationCaption: `Made Just for ${recipientName}`,
      messageBadge: 'Personal Note',
      finaleHeading: `You Are So Appreciated, ${recipientName}`,
      finaleMessage:
        customFinal ||
        'No special occasion. No big reason. I just wanted to remind you how special you are. ❤️✨',
      finaleEffect: 'petals',
      finaleEffectButtonLabel: 'Send Warmth ✨',
    };
  }

  if (occasion === 'Thank You' || occasion === 'Appreciation') {
    return {
      badgeLabel,
      welcomeEyebrow: 'A heartfelt note of gratitude for',
      celebrationCaption: `Thank You, ${recipientName}`,
      messageBadge: 'Note of Gratitude',
      finaleHeading: `Thank You for Being You, ${recipientName}`,
      finaleMessage:
        customFinal ||
        'Today, I just wanted to say thank you for being you. You make a difference. 🌸',
      finaleEffect: 'petals',
      finaleEffectButtonLabel: 'Shower Petals 🌸',
    };
  }

  if (occasion === 'Family Love' || relationship === 'Parent') {
    return {
      badgeLabel,
      welcomeEyebrow:
        relationship === 'Parent'
          ? 'With endless love and gratitude for'
          : 'A family keepsake made with love for',
      celebrationCaption: `With All Our Love, ${recipientName}`,
      messageBadge: 'Family Note',
      finaleHeading: `Thank You for Everything, ${recipientName}`,
      finaleMessage:
        customFinal ||
        'Thank you for everything. No words will ever be enough to express how much you mean to me. ❤️',
      finaleEffect: 'petals',
      finaleEffectButtonLabel: 'Send Warmth 🌸',
    };
  }

  if (occasion === 'Congratulations') {
    return {
      badgeLabel,
      welcomeEyebrow: 'Celebrating a proud milestone for',
      celebrationCaption: `So Proud of You, ${recipientName}!`,
      messageBadge: 'Celebration Note',
      finaleHeading: `Congratulations, ${recipientName}!`,
      finaleMessage:
        customFinal ||
        'Your hard work brought you here. Celebrate this moment — you deserve it! 🎉',
      finaleEffect: 'confetti',
      finaleEffectButtonLabel: 'More Confetti! 🎉',
    };
  }

  if (occasion === 'Proposal') {
    return {
      badgeLabel,
      welcomeEyebrow: 'A special moment from the heart for',
      celebrationCaption: `Always & Forever, ${recipientName}`,
      messageBadge: 'From My Heart',
      finaleHeading: `Forever Starts With You, ${recipientName}`,
      finaleMessage:
        customFinal ||
        'Some feelings are too special to remain unspoken. ❤️',
      finaleEffect: 'hearts',
      finaleEffectButtonLabel: 'Send More Love ❤️',
    };
  }

  if (occasion === 'Friendship' || occasion === 'Special Memories') {
    return {
      badgeLabel,
      welcomeEyebrow: 'Your surprise is ready,',
      celebrationCaption: `Memories With ${recipientName}`,
      messageBadge: 'Friendship Note',
      finaleHeading: `So Grateful for You, ${recipientName}`,
      finaleMessage:
        customFinal ||
        'Life is a little more beautiful and a lot more fun with a friend like you. 🫶',
      finaleEffect: 'sparkles',
      finaleEffectButtonLabel: 'More Sparkles ✨',
    };
  }

  return {
    badgeLabel,
    welcomeEyebrow: `A ${badgeLabel} surprise made just for`,
    celebrationCaption: `Made Just for ${recipientName}`,
    messageBadge: 'Personal Message',
    finaleHeading: `Warmest Wishes, ${recipientName}`,
    finaleMessage:
      customFinal ||
      'Thank you for all the moments that matter. Hope this brought a smile to your face today. ✨',
    finaleEffect: 'sparkles',
    finaleEffectButtonLabel: 'More Sparkles ✨',
  };
}
