export type CourseRecord = {
  semester: string;
  name: string;
  classInfo: string;
  joinCode: string;
  instructor: string;
  type?: "mixed" | "student" | "teacher";
  members?: number;
};
