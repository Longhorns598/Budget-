import Layout from './components/Layout';
import { useStore } from './store/useStore';
import Dashboard from './components/Dashboard/Dashboard';
import Bills from './components/Bills/Bills';
import Spending from './components/Spending/Spending';
import CalendarView from './components/Calendar/CalendarView';
import Reports from './components/Reports/Reports';
import Income from './components/Income/Income';
import DebtTracker from './components/Debt/DebtTracker';
import Insights from './components/Insights/Insights';

export default function App() {
  const store = useStore();

  return (
    <Layout>
      {(page) => {
        switch (page) {
          case 'dashboard': return <Dashboard store={store} />;
          case 'bills':     return <Bills store={store} />;
          case 'spending':  return <Spending store={store} />;
          case 'calendar':  return <CalendarView store={store} />;
          case 'reports':   return <Reports store={store} />;
          case 'income':    return <Income store={store} />;
          case 'debt':      return <DebtTracker store={store} />;
          case 'insights':  return <Insights store={store} />;
          default:          return <Dashboard store={store} />;
        }
      }}
    </Layout>
  );
}
