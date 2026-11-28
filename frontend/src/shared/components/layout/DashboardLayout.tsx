import { Layout } from 'antd'
import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'
import GlobalSearch from '../common/GlobalSearch'

/** Page shell: sidebar + scrolling content card. Styles live in shared/styles/global.css. */
export default function DashboardLayout() {
  return (
    <Layout className="app-layout">
      <Sidebar />
      <Layout.Content className="app-content">
        <div className="app-topbar">
          <GlobalSearch />
        </div>
        <Outlet />
      </Layout.Content>
    </Layout>
  )
}
