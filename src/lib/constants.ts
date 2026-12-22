export const BUSINESS=['AI Automation','Software Development','Cloud & DevOps','Digital Marketing & SEO','Cynbit Studio','Revio','TenantEase','Not sure yet'] as const;
export const STUDENT=['Full Stack SaaS Lab','Python Backend Lab','AI & Vector Intelligence Lab','Frontend Ops Dashboard Lab','QA & Test Automation Lab','UI/UX & Design Systems Lab'] as const;
export const STATUS={NEW:'Received',UNDER_REVIEW:'Under review',WAITING_INFO:'Waiting for information',OVERVIEW_READY:'Overview ready',CLOSED:'Closed'} as const;
export type StatusKey=keyof typeof STATUS;
export const transitions:Record<StatusKey,StatusKey[]>={NEW:['UNDER_REVIEW','CLOSED'],UNDER_REVIEW:['WAITING_INFO','OVERVIEW_READY','CLOSED'],WAITING_INFO:['UNDER_REVIEW','CLOSED'],OVERVIEW_READY:['CLOSED'],CLOSED:[]};
export const OFFICIAL='https://www.cynbit.in';
