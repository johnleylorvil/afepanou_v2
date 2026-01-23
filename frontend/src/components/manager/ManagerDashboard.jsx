import React, { useState, useContext } from 'react';
import { Routes, Route, Link, useLocation, Navigate } from 'react-router-dom';
import { AuthContext } from '../../App';
import { Button } from '@/components/ui/button';
import { 
  LayoutDashboard, 
  Package, 
  Users as UsersIcon, 
  ShoppingCart, 
  MapPin, 
  Building2, 
  Calendar,
  FileText,
  LogOut,
  Menu,
  X,
  UserCog,
  FolderOpen,
  Image,
  Layout
} from 'lucide-react';
import Overview from './Overview';
import Sites from './Sites';
import Suppliers from './Suppliers';
import Products from './Products';
import Clients from './Clients';
import Orders from './Orders';
import Sessions from './Sessions';
import Reports from './Reports';
import Users from './Users';
import Categories from './Categories';
import Banners from './Banners';
import MediaContent from './MediaContent';

const ManagerDashboard = () => {
  const { user, logout } = useContext(AuthContext);
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = [
    { path: '/admin', icon: LayoutDashboard, label: 'Tableau de bord', testId: 'nav-dashboard' },
    { path: '/admin/sites', icon: Building2, label: 'Sites', testId: 'nav-sites' },
    { path: '/admin/suppliers', icon: MapPin, label: 'Fournisseurs', testId: 'nav-suppliers' },
    { path: '/admin/products', icon: Package, label: 'Produits', testId: 'nav-products' },
    { path: '/admin/categories', icon: FolderOpen, label: 'Catégories', testId: 'nav-categories' },
    { path: '/admin/clients', icon: UsersIcon, label: 'Clients', testId: 'nav-clients' },
    { path: '/admin/orders', icon: ShoppingCart, label: 'Commandes', testId: 'nav-orders' },
    { path: '/admin/sessions', icon: Calendar, label: 'Sessions', testId: 'nav-sessions' },
    { path: '/admin/users', icon: UserCog, label: 'Utilisateurs', testId: 'nav-users' },
    { path: '/admin/banners', icon: Image, label: 'Bannières', testId: 'nav-banners' },
    { path: '/admin/media-content', icon: Layout, label: 'Contenu Média', testId: 'nav-media-content' },
    { path: '/admin/reports', icon: FileText, label: 'Rapports', testId: 'nav-reports' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      {/* Top Bar */}
      <div className="bg-white border-b border-slate-200 shadow-sm sticky top-0 z-50">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              data-testid="mobile-menu-toggle"
            >
              {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-xl flex items-center justify-center">
                <Package className="w-6 h-6 text-white" />
              </div>
              <div className="hidden sm:block">
                <h1 className="text-xl font-bold bg-gradient-to-r from-blue-700 to-indigo-800 bg-clip-text text-transparent">
                  E-LOGISTIK
                </h1>
                <p className="text-xs text-slate-500">Manager</p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-medium text-slate-700" data-testid="user-name">{user?.full_name}</p>
              <p className="text-xs text-slate-500">{user?.email}</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={logout}
              className="border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 hover:border-red-300"
              data-testid="logout-btn"
            >
              <LogOut className="h-4 w-4 mr-1" />
              <span className="hidden sm:inline">Déconnexion</span>
            </Button>
          </div>
        </div>
      </div>

      <div className="flex">
        {/* Sidebar */}
        <aside
          className={`
            fixed lg:sticky top-[57px] left-0 h-[calc(100vh-57px)] z-40
            bg-white border-r border-slate-200 shadow-lg lg:shadow-none
            w-64 transition-transform duration-300 ease-in-out
            ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
          `}
        >
          <nav className="p-4 space-y-1" data-testid="manager-sidebar">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path || 
                (item.path === '/admin' && location.pathname === '/admin/');
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setSidebarOpen(false)}
                  data-testid={item.testId}
                  className={`
                    flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium
                    transition-all duration-200
                    ${
                      isActive
                        ? 'bg-gradient-to-r from-blue-600 to-indigo-700 text-white shadow-md'
                        : 'text-slate-700 hover:bg-slate-100'
                    }
                  `}
                >
                  <item.icon className="h-5 w-5" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-4 lg:p-6 overflow-x-hidden">
          <Routes>
            <Route index element={<Overview />} />
            <Route path="sites" element={<Sites />} />
            <Route path="suppliers" element={<Suppliers />} />
            <Route path="products" element={<Products />} />
            <Route path="categories" element={<Categories />} />
            <Route path="clients" element={<Clients />} />
            <Route path="orders" element={<Orders />} />
            <Route path="sessions" element={<Sessions />} />
            <Route path="users" element={<Users />} />
            <Route path="banners" element={<Banners />} />
            <Route path="media-content" element={<MediaContent />} />
            <Route path="reports" element={<Reports />} />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Routes>
        </main>
      </div>

      {/* Overlay for mobile sidebar */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  );
};

export default ManagerDashboard;