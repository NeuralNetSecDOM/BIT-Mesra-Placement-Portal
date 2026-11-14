export type Role = 'admin'|'coordinator'|'viewer';
export type Student = {
  id: string;
  studentId: string;
  name: string;
  program?: string;
  branch: string;
  batch: string;
  email?: string;
  phone?: string;
  status: 'Eligible' | 'Placed' | 'Not Placed' | 'Higher Studies' | 'Not Participating';
  createdAt?: any;
  updatedAt?: any;
};
export type Offer = {id:string; studentId:string; studentName:string; company:string; role:string; mode:'On-campus'|'Off-campus'; type:'Internship'|'6-Month Internship'|'FTE'|'Internship + FTE'|'PPO'|'Other'; location:string; workMode:string; ctc?:number; base?:number; variable?:number; stipend?:number; duration?:number; status:string; offerDate?:string; joiningDate?:string; ppo?:string; createdAt?:any};
export type Company = {id:string; name:string; industry?:string; website?:string; contact?:string; roles?:string; locations?:string; notes?:string};