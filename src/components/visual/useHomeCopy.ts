"use client";

import { useLanguage } from "@/i18n/LanguageProvider";

const copy = {
  en: {
    projects: "My projects", practice: "Start practicing", performance: "Create a performance",
    editPerformance: "Edit performance", kicker: "You don't have to hear it to feel the rhythm.",
    description: "See every beat. Make every move your own.",
    subheading: "One rhythm. Infinite expressions. Find yours.",
    pause: "Pause motion", resume: "Resume motion", reduced: "Reduced motion",
    credits: "Photography & credits", back: "Back to home", library: "Your movement, collected.",
    libraryNote: "Your videos. Your progress. Ready for the next beat.",
    local: "Stored on this device", loading: "Loading your projects…", empty: "Your first move starts here.",
    emptyNote: "Upload a video to start. Your saved practice and performance projects will appear here.",
    newProject: "Upload a new video", previous: "Previous project", next: "Next project",
    project: "Project", of: "of", creating: "Creating…", opening: "Opening…",
    practiceVersion: "Practice", performanceVersion: "Performance", export: "Export practice video",
    deletePractice: "Delete practice project", deletePerformance: "Delete performance project",
    noCover: "No preview yet", updated: "Updated", allProjects: "Browse projects", untitled: "Untitled project",
    pausePreview: "Pause video preview", playPreview: "Play video preview",
    view: "Library view", cardView: "Card view", cdView: "CD view", deleteProject: "Delete project", deleting: "Deleting project…", deleteFailed: "The project could not be fully deleted. Please retry.",
    practiceTitle: "Find your rhythm.", performanceTitle: "Make it a performance.",
    uploadNote: "Start with your video. Everything is processed and saved on this device.",
    tools: "Explore more", analyzer: "Motion analyzer", analyzerNote: "Compare your movement with the original.",
    haptics: "Wear the beat", hapticsNote: "Explore the companion rhythm app.",
  },
  "zh-CN": {
    projects: "我的项目", practice: "开始练习", performance: "创作演出",
    editPerformance: "编辑演出", kicker: "不必听见，也能看见节奏",
    description: "让每一拍清晰可见，让每一步准确合拍。",
    subheading: "一种节奏，无数种表达。找到属于你的那一种。",
    pause: "暂停动态", resume: "继续动态", reduced: "减少动态",
    credits: "摄影与素材", back: "返回首页", library: "每一次起舞，都在这里。",
    libraryNote: "你的视频，你的进步。随时接着下一拍。",
    local: "保存在此设备", loading: "正在加载你的项目…", empty: "从你的第一支舞开始。",
    emptyNote: "上传一段视频，开始练习或创作。保存过的项目都会出现在这里。",
    newProject: "上传新视频", previous: "上一个项目", next: "下一个项目",
    project: "项目", of: "/", creating: "创建中…", opening: "打开中…",
    practiceVersion: "练习", performanceVersion: "演出", export: "导出练习视频",
    deletePractice: "删除练习项目", deletePerformance: "删除演出项目",
    noCover: "暂无预览", updated: "更新于", allProjects: "浏览项目", untitled: "未命名项目",
    pausePreview: "暂停视频预览", playPreview: "播放视频预览",
    view: "项目库视图", cardView: "卡片视图", cdView: "CD 视图", deleteProject: "删除项目", deleting: "正在删除项目…", deleteFailed: "项目未能完整删除，请重试。",
    practiceTitle: "找到你的节奏。", performanceTitle: "让创意登上舞台。",
    uploadNote: "从你的视频开始。所有处理与保存，均在此设备完成。",
    tools: "探索更多", analyzer: "动作校准器", analyzerNote: "跟练复盘，对比你的动作与原视频。",
    haptics: "随身节拍震动器", hapticsNote: "探索随身节奏伴侣。",
  },
};

export function useHomeCopy() {
  const { language } = useLanguage();
  return copy[language];
}
