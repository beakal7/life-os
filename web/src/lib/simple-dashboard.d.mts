export function easternDate(now?: Date): string;
export function calendarMonth(month: string): {offset:number; dates:string[]};
export function faithStats(days: {date:string;psalms_count:number;mahlet_status:string}[],month:string,today:string): {completedDays:number;monthComplete:number;monthsMet:number;monthAttended:boolean;monthPlanned:boolean};
export function remainingMonths(today:string,deadline:string): number;
