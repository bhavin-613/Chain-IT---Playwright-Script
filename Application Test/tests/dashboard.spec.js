import { test } from '../../common/test.js'
import LoginPage from '../pages/LoginPage.js'
import DashboardPage from '../pages/DashboardPage.js'
import ApplicationsPage from '../pages/ApplicationsPage.js'
import LogsPage from '../pages/LogsPage.js'
import SettingsPage from '../pages/SettingsPage.js'
import DocumentationPage from '../pages/DocumentationPage.js'

test.describe('Developer Platform - Dashboard', () => {
  test('should verify dashboard and all action modules', async ({ page }) => {
    const dashboardPage = new DashboardPage(page)

    // Login
    await new LoginPage(page).login()

    // Verify Dashboard
    await dashboardPage.verifyDashboard()

    // Verify Sidebar
    await dashboardPage.verifySidebar()

    // ==========================================
    // APPLICATIONS
    // ==========================================

    await dashboardPage.openApplications()

    await new ApplicationsPage(page).verifyApplicationsPage()

    // RETURN TO DASHBOARD
    await dashboardPage.goToDashboard()

    // ==========================================
    // MONITOR / LOGS
    // ==========================================

    await dashboardPage.openMonitor()

    await new LogsPage(page).verifyLogsPage()

    // RETURN TO DASHBOARD
    await dashboardPage.goToDashboard()

    // ==========================================
    // SETTINGS
    // ==========================================

    await dashboardPage.openSettings()

    await new SettingsPage(page).verifySettingsPage()

    // RETURN TO DASHBOARD
    await dashboardPage.goToDashboard()

    // ==========================================
    // DOCUMENTATION
    // ==========================================

    await dashboardPage.openDocumentation()

    await new DocumentationPage(page).verifyDocumentationPage()

    // RETURN TO DASHBOARD
    await page.goBack()
  })
})
