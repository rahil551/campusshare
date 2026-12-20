import { createBrowserRouter } from 'react-router';
import Layout from './components/Layout';
import Login from './pages/Login';
import Library from './pages/Library';
import MyFiles from './pages/MyFiles';
import Upload from './pages/Upload';
import FileDetail from './pages/FileDetail';
import Profile from './pages/Profile';
import ExamCrunch from './pages/ExamCrunch';
import Revise from './pages/Revise';
import AchievementsPage from './features/achievements/AchievementsPage';
import DiscussionsPage from './features/discussions/DiscussionsPage';
import NewThreadPage from './features/discussions/NewThreadPage';
import ThreadPage from './features/discussions/ThreadPage';
import NotFound from './pages/NotFound';
import RouteError from './pages/RouteError';
import AdminRequests from './pages/AdminRequests';

export const router = createBrowserRouter([
  { path: '/login', Component: Login, ErrorBoundary: RouteError },
  {
    path: '/',
    Component: Layout,
    ErrorBoundary: RouteError,
    children: [
      { index: true, Component: Library },
      { path: 'crunch', Component: ExamCrunch },
      { path: 'revise', Component: Revise },
      { path: 'discuss', Component: DiscussionsPage },
      { path: 'discuss/new', Component: NewThreadPage },
      { path: 'admin/requests', Component: AdminRequests },
      { path: 'discuss/:id', Component: ThreadPage },
      { path: 'achievements', Component: AchievementsPage },
      { path: 'mine', Component: MyFiles },
      { path: 'upload', Component: Upload },
      { path: 'files/:id', Component: FileDetail },
      { path: 'profile', Component: Profile },
      { path: '*', Component: NotFound },
    ],
  },
]);
