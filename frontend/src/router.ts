import { createRouter, createWebHistory } from 'vue-router';
import { useStore } from '@/store';

import LoginView from '@/views/user/LoginView.vue';
import ExternalLoginView from '@/views/user/ExternalLoginView.vue';
import RegistrationConfirmationView from '@/views/user/RegistrationConfirmationView.vue';
import CourseSelectionView from '@/views/CourseSelectionView.vue';

import HomeView from '@/views/HomeView.vue';
import ManagementView from '@/views/teacher/ManagementView.vue';
import QuestionsView from '@/views/teacher/questions/QuestionsView.vue';
import TopicsView from '@/views/teacher/TopicsView.vue';
import TournamentsView from '@/views/teacher/tournaments/TournamentsView.vue';
import GenerationView from '@/views/teacher/generation/GenerationView.vue';
import QuizzesView from '@/views/teacher/quizzes/QuizzesView.vue';
import StudentsView from '@/views/teacher/students/StudentsView.vue';
import StudentView from '@/views/student/StudentView.vue';
import AvailableQuizzesView from '@/views/student/AvailableQuizzesView.vue';
import SolvedQuizzesView from '@/views/student/SolvedQuizzesView.vue';
import QuizView from '@/views/student/quiz/QuizView.vue';
import ResultsView from '@/views/student/quiz/ResultsView.vue';
import DashboardView from '@/views/student/dashboard/DashboardView.vue';
import ScanView from '@/views/student/ScanView.vue';
import CodeView from '@/views/student/CodeView.vue';

import TournamentsListView from './views/student/tournament/TournamentsListView.vue';

import AdminManagementView from '@/views/admin/AdminManagementView.vue';
import NotFoundView from '@/views/NotFoundView.vue';
import ExportCourseView from '@/views/teacher/impexp/ExportCourseView.vue';
import AssessmentsView from '@/views/teacher/assessments/AssessmentsView.vue';
import CreateQuizzesView from '@/views/student/CreateQuizzesView.vue';

import QuestionSubmissionView from '@/views/questionsubmission/QuestionSubmissionView.vue';
import SortQuestionSubmissionsByStudentView from '@/views/questionsubmission/SortQuestionSubmissionsByStudentView.vue';
import StudentDiscussionsView from '@/views/student/discussions/StudentDiscussionsView.vue';
import TeacherDiscussionsView from '@/views/teacher/discussions/TeacherDiscussionsView.vue';
import TournamentResultsView from '@/views/student/tournament/TournamentResultsView.vue';
import ExportAllView from '@/views/admin/ExportAllView.vue';
import { refreshSafeExamBrowserKeys } from '@/services/SafeExamBrowser';
import LlmSettingsView from '@/views/admin/LlmSettingsView.vue';
import GenerationUsageView from '@/views/admin/GenerationUsageView.vue';
import CoursesView from '@/views/admin/courses/CoursesView.vue';
import UsersView from '@/views/admin/UsersView.vue';

const APP_NAME = import.meta.env.VUE_APP_NAME || 'Quizzes Tutor';

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView,
      meta: { title: APP_NAME, requiredAuth: 'None' },
    },
    {
      path: '/login',
      name: 'login',
      component: LoginView,
      meta: {
        requiredAuth: 'None',
        title: APP_NAME + ' - Login Fenix',
      },
    },
    {
      path: '/login/external',
      name: 'external-login',
      component: ExternalLoginView,
      meta: {
        requiredAuth: 'None',
        title: APP_NAME + ' - Login External',
      },
    },
    {
      path: '/registration/confirmation',
      name: 'registration-confirmation',
      component: RegistrationConfirmationView,
      meta: {
        title: APP_NAME + ' - Registration Confirmation',
        requiredAuth: 'None',
      },
    },
    {
      path: '/courses',
      name: 'courses',
      component: CourseSelectionView,
      meta: {
        title: APP_NAME + ' - Course Selection',
        requiredAuth: 'None',
      },
    },
    {
      path: '/management',
      name: 'management',
      component: ManagementView,
      children: [
        {
          path: 'questions',
          name: 'questions-management',
          component: QuestionsView,
          meta: {
            title: APP_NAME + ' - Questions',
            requiredAuth: 'Teacher',
          },
        },
        {
          path: 'topics',
          name: 'topics-management',
          component: TopicsView,
          meta: {
            title: APP_NAME + ' - Topics',
            requiredAuth: 'Teacher',
          },
        },
        {
          path: 'tournaments',
          name: 'tournaments-management',
          component: TournamentsView,
          meta: {
            title: APP_NAME + ' - Tournaments',
            requiredAuth: 'Teacher',
          },
        },
        {
          path: 'quizzes',
          name: 'quizzes-management',
          component: QuizzesView,
          meta: {
            title: APP_NAME + ' - Quizzes',
            requiredAuth: 'Teacher',
          },
        },
        {
          path: 'assessments',
          name: 'assessments-management',
          component: AssessmentsView,
          meta: {
            title: APP_NAME + ' - Assessment Topics',
            requiredAuth: 'Teacher',
          },
        },
        {
          path: 'students',
          name: 'students-management',
          component: StudentsView,
          meta: {
            title: APP_NAME + ' - Students',
            requiredAuth: 'Teacher',
          },
        },
        {
          path: 'export',
          name: 'export-management',
          component: ExportCourseView,
          meta: {
            title: APP_NAME + ' - Export',
            requiredAuth: 'Teacher',
          },
        },
        {
          path: 'submissions/students',
          name: 'sort-by-student-submissions',
          component: SortQuestionSubmissionsByStudentView,
          meta: {
            title: APP_NAME + ' - Sort by Student Submissions',
            requiredAuth: 'Teacher',
          },
        },
        {
          path: 'submissions',
          name: 'teacher-submissions',
          component: QuestionSubmissionView,
          meta: {
            title: APP_NAME + ' - Submissions',
            requiredAuth: 'Teacher',
          },
        },
        {
          path: 'generation',
          name: 'generation-management',
          component: GenerationView,
          meta: {
            title: APP_NAME + ' - Generate Questions',
            requiredAuth: 'QuestionGeneration',
          },
        },
        {
          path: 'discussions',
          name: 'teacher-discussions',
          component: TeacherDiscussionsView,
          meta: {
            title: APP_NAME + ' - Discussions',
            requiredAuth: 'Teacher',
          },
        },
      ],
    },
    {
      path: '/student',
      name: 'student',
      component: StudentView,
      children: [
        {
          path: 'available',
          name: 'available-quizzes',
          component: AvailableQuizzesView,
          meta: {
            title: APP_NAME + ' - Available Quizzes',
            requiredAuth: 'Student',
          },
        },
        {
          path: 'create',
          name: 'create-quizzes',
          component: CreateQuizzesView,
          meta: {
            title: APP_NAME + ' - Create Quizzes',
            requiredAuth: 'Student',
          },
        },
        {
          path: 'solved',
          name: 'solved-quizzes',
          component: SolvedQuizzesView,
          meta: {
            title: APP_NAME + ' - Solved Quizzes',
            requiredAuth: 'Student',
          },
        },
        {
          path: 'quiz',
          name: 'solve-quiz',
          component: QuizView,
          meta: {
            title: APP_NAME + ' - Quiz',
            requiredAuth: 'Student',
          },
        },
        {
          path: 'results',
          name: 'quiz-results',
          component: ResultsView,
          meta: {
            title: APP_NAME + ' - Results',
            requiredAuth: 'Student',
          },
        },
        {
          path: 'dashboard',
          name: 'dashboard',
          component: DashboardView,
          meta: {
            title: APP_NAME + ' - Dashboard',
            requiredAuth: 'Student',
          },
        },
        {
          path: 'scan',
          name: 'scan',
          component: ScanView,
          meta: {
            title: APP_NAME + ' - Scan',
            requiredAuth: 'Student',
          },
        },
        {
          path: 'discussions',
          name: 'discussions',
          component: StudentDiscussionsView,
          meta: {
            title: APP_NAME + ' - Discussion',
            requiredAuth: 'Student',
          },
        },
        {
          path: 'code',
          name: 'code',
          component: CodeView,
          meta: {
            title: APP_NAME + ' - Code',
            requiredAuth: 'Student',
          },
        },
        {
          path: 'tournaments/open',
          name: 'open-tournaments',
          component: TournamentsListView,
          props: { type: 'OPEN' },
          meta: {
            title: APP_NAME + ' - Tournament',
            requiredAuth: 'Student',
          },
        },
        {
          path: 'tournaments/closed',
          name: 'closed-tournaments',
          component: TournamentsListView,
          props: { type: 'CLOSED' },
          meta: {
            title: APP_NAME + ' - Tournament',
            requiredAuth: 'Student',
          },
        },
        {
          path: 'tournament',
          name: 'tournament-participants',
          component: TournamentResultsView,
          props: (route) => ({ id: route.query.id }),
          meta: {
            title: APP_NAME + ' - Tournament Participants',
            requiredAuth: 'Student',
          },
        },
        {
          path: 'submissions',
          name: 'student-submissions',
          component: QuestionSubmissionView,
          meta: {
            title: APP_NAME + ' - Submissions',
            requiredAuth: 'Student',
          },
        },
      ],
    },
    {
      path: '/teacher/tournament',
      name: 'tournament-dashboard',
      component: TournamentResultsView,
      props: (route) => ({ id: route.query.id }),
      meta: {
        title: APP_NAME + ' - Tournament Dashboard',
        requiredAuth: 'Teacher',
      },
    },
    {
      path: '/admin',
      name: 'admin',
      component: AdminManagementView,
      children: [
        {
          path: 'users',
          name: 'usersAdmin',
          component: UsersView,
          meta: {
            title: APP_NAME + ' - Manage users',
            requiredAuth: 'Admin',
          },
        },
        {
          path: 'courses',
          name: 'courseAdmin',
          component: CoursesView,
          meta: {
            title: APP_NAME + ' - Manage courses',
            requiredAuth: 'Admin',
          },
        },
        {
          path: 'llm',
          name: 'llmSettings',
          component: LlmSettingsView,
          meta: {
            title: APP_NAME + ' - Question generation model',
            requiredAuth: 'SystemAdmin',
          },
        },
        {
          path: 'generation-usage',
          name: 'generationUsage',
          component: GenerationUsageView,
          meta: {
            title: APP_NAME + ' - Question generation usage',
            requiredAuth: 'SystemAdmin',
          },
        },
        {
          path: 'export',
          name: 'exportAll',
          component: ExportAllView,
          meta: {
            title: APP_NAME + ' - Manage courses',
            requiredAuth: 'Admin',
          },
        },
      ],
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: NotFoundView,
      meta: { title: 'Page Not Found', requiredAuth: 'None' },
    },
  ],
});

router.beforeEach(async (to) => {
  const store = useStore();
  if (to.meta?.requiredAuth == 'None') {
    return true;
  } else if (to.meta?.requiredAuth == 'Admin' && store.isAdmin) {
    return true;
  } else if (to.meta?.requiredAuth == 'SystemAdmin' && store.isSystemAdmin) {
    return true;
  } else if (to.meta?.requiredAuth == 'QuestionGeneration' && store.canGenerateQuestions) {
    return true;
  } else if (to.meta?.requiredAuth == 'Teacher' && store.isTeacher) {
    return true;
  } else if (to.meta?.requiredAuth == 'Student' && store.isStudent) {
    return true;
  } else {
    return '/';
  }
});

router.afterEach(async (to) => {
  void refreshSafeExamBrowserKeys();
  const store = useStore();
  document.title = (to.meta?.title as string) || '';
  store.clearLoading();
});

export default router;
