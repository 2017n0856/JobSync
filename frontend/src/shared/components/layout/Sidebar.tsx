import { useState, useEffect } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { Layout, Menu, Avatar, Button, Typography, Drawer } from 'antd'
import { HomeOutlined, UserOutlined, TeamOutlined, FileTextOutlined, BankOutlined, LogoutOutlined, MenuOutlined, CloseOutlined, SettingOutlined, SafetyOutlined, WalletOutlined } from '@ant-design/icons'
import { useAuthStore } from '../../../app/store/authStore'

const { Sider } = Layout
const { Text } = Typography

const navigation = [
  { key: '/dashboard', icon: <HomeOutlined />, label: 'Dashboard' },
  { key: '/clients', icon: <UserOutlined />, label: 'Clients' },
  { key: '/workers', icon: <TeamOutlined />, label: 'Workers' },
  { key: '/tasks', icon: <FileTextOutlined />, label: 'Tasks' },
  { key: '/institutes', icon: <BankOutlined />, label: 'Institutes' },
  { key: '/payments', icon: <WalletOutlined />, label: 'Payments' },
  { key: '/settings', icon: <SettingOutlined />, label: 'Settings' },
  { key: '/users', icon: <SafetyOutlined />, label: 'Users', adminOnly: true },
]

export default function Sidebar() {
  const { pathname } = useLocation()
  const { user, logout } = useAuthStore()
  const [mobileDrawerVisible, setMobileDrawerVisible] = useState(false)
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth <= 768)
    }
    
    checkMobile()
    window.addEventListener('resize', checkMobile)
    
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  const handleLogout = () => {
    logout()
    setMobileDrawerVisible(false)
  }

  // Highlight the section for nested pages too, e.g. /clients/12 -> /clients
  const getSelectedKey = () => '/' + (pathname.split('/')[1] || 'dashboard')

  const handleNavClick = () => {
    if (isMobile) {
      setMobileDrawerVisible(false)
    }
  }

  const renderSidebarContent = () => (
    <>
      <div className="sidebar-logo">JobSync</div>
      
      <Menu
        theme="dark"
        mode="inline"
        selectedKeys={[getSelectedKey()]}
        items={navigation.filter((item) => !item.adminOnly || user?.role === 'admin').map(item => ({
          key: item.key,
          icon: item.icon,
          label: <NavLink to={item.key} onClick={handleNavClick}>{item.label}</NavLink>,
        }))}
        style={{ flex: 1, borderRight: 0 }}
      />

      <div className="sidebar-user">
        <div className="sidebar-user-info">
          <Avatar 
            size={32} 
            icon={<UserOutlined />}
            style={{ marginRight: 12 }}
          />
          <div>
            <div style={{ color: 'white', fontSize: '14px', fontWeight: 500 }}>
              {user?.name}
            </div>
            <Text style={{ color: 'rgba(255, 255, 255, 0.65)', fontSize: '12px' }}>
              @{user?.username}
            </Text>
          </div>
        </div>
        <Button
          type="text"
          icon={<LogoutOutlined />}
          onClick={handleLogout}
          style={{ color: 'rgba(255, 255, 255, 0.65)', width: '100%' }}
        >
          Logout
        </Button>
      </div>
    </>
  )

  return (
    <>
      <Button
        className="sidebar-mobile-button"
        type="primary"
        icon={<MenuOutlined />}
        onClick={() => setMobileDrawerVisible(true)}
        size="large"
      />
      
      <Sider width={250} theme="dark" className="sidebar">
        {renderSidebarContent()}
      </Sider>

      <Drawer
        title={
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ color: 'white' }}>JobSync</span>
            <Button
              type="text"
              icon={<CloseOutlined />}
              onClick={() => setMobileDrawerVisible(false)}
              style={{ color: 'white' }}
            />
          </div>
        }
        placement="left"
        onClose={() => setMobileDrawerVisible(false)}
        open={mobileDrawerVisible}
        width={250}
        styles={{
          body: { padding: 0, backgroundColor: '#001529' },
          header: { backgroundColor: '#001529', borderBottom: '1px solid rgba(255, 255, 255, 0.1)' },
        }}
      >
        <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
          {renderSidebarContent()}
        </div>
      </Drawer>
    </>
  )
} 