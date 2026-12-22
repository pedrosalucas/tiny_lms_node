import { type SQLOutputValue, type StatementResultingChanges } from "node:sqlite";
import { Query } from "../../core/utils/abstract.ts";

type CourseData = {
  id: number;
  slug: string;
  title: string;
  description: string;
  lessons: number;
  hours: number;
  created: string;
};

type CourseCreate = Omit<CourseData, 'id' | 'created'>;

type LessonData = {
  id: number;
  course_id: number; 
  slug: string;
  title: string;
  description: string;
  seconds:number;
  video: string;
  order: number;
  free: number;
  created: string;
};

type LessonCreate = Omit<LessonData, 'id' | 'created' | 'course_id'> & {
  courseSlug: string;
};
 
export class LmsQuery extends Query {
  insertCourse({ slug, title, description, lessons, hours }: CourseCreate
  ): StatementResultingChanges {
    return this.db.query(/*sql*/ `
      INSERT OR IGNORE INTO "courses"
        ("slug", "title", "description", "lessons", "hours")
      VALUES (?,?,?,?,?)`
    )
    .run(slug, title, description, lessons, hours);
  };

  insertLesson({
    courseSlug, slug, title, description, seconds, video, order, free
  }: LessonCreate
  ): StatementResultingChanges  {
    return this.db.query(/*sql*/ `
        INSERT OR IGNORE INTO "lessons"
        ("course_id", "slug", "title", "description",
          "seconds", "video", "order", "free")
        VALUES ((SELECT "id" from "courses" WHERE "slug" = ?), ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(courseSlug, slug, title, description, seconds, video, order, free);
  };

  selectCourse(slug: string): Record<string, SQLOutputValue> | undefined {
    return this.db.prepare(/*sql*/`
      SELECT "slug", "title", "description", "lessons", "hours", "created"
      FROM "courses"
      WHERE "slug" = ?
    `).get(slug);
  };

  selectCourses(): Record<string, SQLOutputValue>[] {
    return this.db.prepare(/*sql*/`
      SELECT "slug", "title", "description", "lessons", "hours", "created"
      FROM "courses"
      ORDER BY  "created"
      LIMIT 100
    `).all();
  };

  selectLesson(courseSlug: string, lessonSlug: string): Record<string, SQLOutputValue> | undefined {
    return this.db.prepare(/*sql*/`
      SELECT "c"."slug" AS 'Curso_Slug', "l"."slug", "l"."title", "l"."description", "l"."seconds", "l"."video", "l"."order", "l"."free", "l"."created"
      FROM "lessons" AS "l"
      INNER JOIN "courses" AS "c" ON "c"."id" = "l"."course_id" AND "c"."slug" = ?
      WHERE "l"."slug" = ?
      ORDER BY "l"."order"
    `).get(courseSlug, lessonSlug);
  };

  selectLessons(): Record<string, SQLOutputValue>[] {
    return this.db.prepare(/*sql*/`
      SELECT "c"."slug" AS 'Curso_Slug', "l"."slug", "l"."title", "l"."description", "l"."seconds", "l"."order", "l"."free"
      FROM "lessons" AS "l"
      INNER JOIN "courses" AS "c" ON "c"."id" = "l"."course_id"
      ORDER BY "c"."created" AND "l"."order"
      LIMIT 100
    `).all();
  };

  selectLessonNav(courseSlug: string, lessonSlug: string): Record<string, SQLOutputValue>[] {
    return this.db.prepare(/*sql*/`
      SELECT "c"."slug" AS 'Curso_Slug', "l"."slug", "l"."title", "l"."description", "l"."seconds", "l"."video", "l"."order", "l"."free", "l"."created"
      FROM "lesson_nav" AS "l"
      INNER JOIN "courses" AS "c" ON "c"."id" = "l"."course_id" AND "c"."slug" = ?
      WHERE "l"."current_slug" = ?
      ORDER BY "l"."order"
    `).all(courseSlug, lessonSlug);
  };

  insertLessonCompleted(
    courseSlug: string, lessonSlug: string, userEmail:string
  ): StatementResultingChanges {
    return this.db.query(/*sql*/`
      INSERT OR IGNORE INTO "lessons_completed"
        ("user_id", "course_id", "lesson_id")
      VALUES (
        (SELECT "id" FROM "users" WHERE "email" = ?),
        (SELECT "id" FROM "courses" WHERE "slug" = ?),
        (SELECT "id" FROM "lessons" WHERE "slug" = ?)
      )
    `).run(userEmail, courseSlug, lessonSlug);
  };

  selectLessonCompleted(
    courseSlug: string, lessonSlug: string, userEmail:string
  ): Record<string, SQLOutputValue> | undefined {
    return this.db.prepare(/*sql*/`
      SELECT "completed"
      FROM "lessons_completed"
      WHERE
        "user_id" = (SELECT "id" FROM "users" WHERE "email" = ?) AND
        "course_id" = (SELECT "id" FROM "courses" WHERE "slug" = ?) AND
        "lesson_id" = (SELECT "id" FROM "lessons" WHERE "slug" = ?)
    `).get(userEmail, courseSlug, lessonSlug);
  };

  selectLessonsCompleted(
    courseSlug: string, userEmail:string
  ): Record<string, SQLOutputValue>[] {
    return this.db.prepare(/*sql*/`
      SELECT "lesson_id", "completed"
      FROM "lessons_completed"
      WHERE
        "user_id" = (SELECT "id" FROM "users" WHERE "email" = ?) AND
        "course_id" = (SELECT "id" FROM "courses" WHERE "slug" = ?)
    `).all(userEmail, courseSlug);
  };

  deleteLessonsCompleted(
    courseSlug: string, userEmail:string
  ): StatementResultingChanges {
    return this.db.prepare(/*sql*/`
      DELETE FROM "lessons_completed"
      WHERE
        "user_id" = (SELECT "id" FROM "users" WHERE "email" = ?) AND
        "course_id" = (SELECT "id" FROM "courses" WHERE "slug" = ?)
    `).run(userEmail, courseSlug);
  };

  selectProgress(userEmail: string, courseSlug: string): Record<string, SQLOutputValue>[] {
    return this.db.prepare(/*sql*/`
      SELECT "l"."id", "lc"."completed" 
      FROM "lessons" AS "l"
      LEFT JOIN "lessons_completed" AS "lc" 
        ON "lc"."lesson_id" = "l"."id"AND
        "lc"."user_id" = (SELECT "id" FROM "users" WHERE "email" = ?)
      WHERE
        "l"."course_id" = (SELECT "id" FROM "courses" WHERE "slug" = ?) 
    `).all(userEmail, courseSlug);
  };

  insertCertificate(userEmail: string, courseSlug: string): Record<string, SQLOutputValue> | undefined {
    return this.db.query(/*sql*/ `
      INSERT OR IGNORE INTO "certificates"
        ("user_id", "course_id")
      VALUES (
        (SELECT "id" FROM "users" WHERE "email" = ?),
        (SELECT "id" FROM "courses" WHERE "slug" = ?)
      )
      RETURNING "id"
    `).get(userEmail, courseSlug);
  };

  selectCertificates(userEmail: string): Record<string, SQLOutputValue>[] {
    return this.db.prepare(/*sql*/`
      SELECT *
      FROM "certificates_full"
      WHERE "user_id" = (SELECT "id" FROM "users" WHERE "email" = ?)
    `).all(userEmail);
  };

  selectCertificate(certificateId: string): Record<string, SQLOutputValue> | undefined {
    return this.db.prepare(/*sql*/`
      SELECT *
      FROM "certificates_full"
      WHERE "id" = ?
    `).get(certificateId);
  };
};
