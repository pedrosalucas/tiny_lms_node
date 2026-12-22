import type { SQLOutputValue } from 'node:sqlite';
import { Api } from '../../core/utils/abstract.ts';
import { RouteError } from '../../core/utils/route-error.ts';
import { LmsQuery } from './query.ts';
import { lmsTables } from './tables.ts';
import { Certificate } from 'node:crypto';

export class LmsApi extends Api {
  query = new LmsQuery(this.db);

  handlers = {
    postCourse: (req, res) => {
      const { slug, title, description, lessons, hours } = req.body;

      const writeResult = this.query.insertCourse(
        { slug, title, description, lessons, hours }
      );

      if (writeResult.changes === 0) throw new RouteError(400, "erro ao criar curso");

      res.status(201).json({
        id: writeResult.lastInsertRowid,
        changes: writeResult.changes,
        title: "curso criado",
      });
    },
    postLesson: (req, res) => {
      const { courseSlug, slug, title, description, seconds, video, order, free } = req.body;

      const writeResult = this.query.insertLesson(
        { courseSlug, slug, title, description, seconds, video, order, free }
      );

      if (writeResult.changes === 0) {
        throw new RouteError(400, "erro ao criar curso");
      };

      res.status(201).json({
        id: writeResult.lastInsertRowid,
        changes: writeResult.changes,
        title: "aula criado",
      });
    },
    getCourse: (req, res) => {
      const { slug } = req.params;
      const course = this.query.selectCourse(slug);

      if(!course) throw new RouteError(404, "Curso não encontrado!");

      const userEmail = 'lucas@email.com'
      let completed: Record<string, SQLOutputValue>[] = [];
      if(userEmail) {
        completed = this.query.selectLessonsCompleted(slug, userEmail);
      };

      res.status(200).json({ course, completed });
    },
    getCourses: (req, res) => {
      const courses = this.query.selectCourses();
      console.log(courses)

      if(!courses) throw new RouteError(404, "Cursos não encontrado!");

      res.status(200).json(courses);
    },
    getLessons: (req, res) => {
      const lessons = this.query.selectLessons();
      console.log(lessons)

      if(!lessons) throw new RouteError(404, "Cursos não encontrado!");

      res.status(200).json(lessons);
    },
    getLesson: (req, res) => {
      const { courseSlug, lessonSlug } = req.params;
      console.log(courseSlug, lessonSlug);
      const lesson = this.query.selectLesson(courseSlug, lessonSlug);
      const lessonNav = this.query.selectLessonNav(courseSlug, lessonSlug);

      if(!lesson) throw new RouteError(404, "Aula não encontrado!");

      const indexNav = lessonNav?.findIndex((l) => l.slug == lesson.slug);
      const prev = indexNav === 0 ? null : lessonNav?.at(indexNav - 1);
      const next = lessonNav?.at(indexNav + 1) ?? null;

      const userEmail = 'lucas@email.com'
      let completed = null;
      if(userEmail) {
        const lessonCompleted = this.query.selectLessonCompleted(
          courseSlug, lessonSlug, userEmail
        );

        if(lessonCompleted) completed = lessonCompleted;
      };

      res.status(200).json({...lesson, prev, next, completed});
    },
    postLessonCompleted: (req, res) => {
      const { courseSlug, lessonSlug, userEmail } = req.body;
      const writeResult = this.query.insertLessonCompleted(
        courseSlug, lessonSlug, userEmail
      );

      if (writeResult.changes === 0) throw new RouteError(400, "Erro ao criar curso.");

      const progress = this.query.selectProgress(userEmail, courseSlug);
      const incompleteLessons = progress.filter((lesson) => !lesson.completed);

      if(progress.length > 0 && incompleteLessons.length === 0) {
        const createdCertificate = this.query.insertCertificate(userEmail, courseSlug);

        if(!createdCertificate) throw new RouteError(400, "Erro ao criar certificado.");

        res.status(201).json({certificate: createdCertificate.id, title: 'Aula Completada!'});
        return;
      };

      res.status(201).json({certificate: null, title: 'Aula Completada!'});
    },
    resetCourse: (req, res) => {
      const { courseSlug, userEmail } = req.body;
      console.log(courseSlug, userEmail);
      
      const writeResult = this.query.deleteLessonsCompleted(
        courseSlug, userEmail
      );

      if (writeResult.changes === 0) throw new RouteError(400, "erro ao resetar curso");

      res.status(200).json('Curso Resetado!');
    },
    getCertificates: (req, res) => {
      const { userEmail } = req.params;
      const certificates = this.query.selectCertificates(userEmail);

      if(!certificates) throw new RouteError(404, "Nenhum certificado encontrado!");

      res.status(200).json(certificates);
    },
    getCertificate: (req, res) => {
      const { id } = req.params;
      const certificates = this.query.selectCertificate(id);

      if(!certificates) throw new RouteError(404, "Nenhum certificado encontrado!");

      res.status(200).json(certificates);
    },
  } satisfies Api['handlers'];
  
  tables(): void {
    this.db.exec(lmsTables);
  };

  routes(): void {
    this.router.post('/lms/course', this.handlers.postCourse);
    this.router.post('/lms/lesson', this.handlers.postLesson);
    this.router.get('/lms/course/:slug', this.handlers.getCourse);
    this.router.get('/lms/courses', this.handlers.getCourses);
    this.router.get('/lms/lessons', this.handlers.getLessons);
    this.router.get('/lms/lesson/:courseSlug/:lessonSlug', this.handlers.getLesson);
    this.router.post('/lms/lesson-completed', this.handlers.postLessonCompleted);
    this.router.delete('/lms/course/reset', this.handlers.resetCourse);
    this.router.get('/lms/certificates/:userEmail', this.handlers.getCertificates);
    this.router.get('/lms/certificate/:id', this.handlers.getCertificate);
  };
};
