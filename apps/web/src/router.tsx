import { createBrowserRouter } from 'react-router';
import Layout from './components/Layout';
import Login from './pages/Login';
import Library from './pages/Library';
import MyFiles from './pages/MyFiles';
import Upload from './pages/Upload';
import FileDetail from './pages/FileDetail';
import Profile from './pages/Profile';
import NotFound from './pages/NotFound';

export const router = createBrowserRouter([
  { path: '/login', Component: Login },
  {
    path: '/',
    Component: Layout,
    children: [
      { index: true, Component: Library },
      { path: 'mine', Component: MyFiles },
      { path: 'upload', Component: Upload },
      { path: 'files/:id', Component: FileDetail },
      { path: 'profile', Component: Profile },
      { path: '*', Component: NotFound },
    ],
  },
]);
