const reportsService = require("../services/reports");
const applicationsService = require("../services/applications");
const animalsService = require("../services/animals");
const usersService = require("../services/users");
const { ROLES, REPORT_ACTIVE_STATUSES, STAFF_ROLES } = require("../constants");

function countReports(reports, status) {
  return reports.filter((report) => report.status === status).length;
}

function countApplications(applications, status) {
  return applications.filter((application) => application.status === status).length;
}

function citizenDashboard(user) {
  const reports = reportsService.listReportsByUser(user.id);
  const applications = applicationsService.listApplicationsByUser(user.id);

  return {
    role: user.role,
    stats: {
      totalReports: reports.length,
      activeReports: reports.filter((report) => REPORT_ACTIVE_STATUSES.includes(report.status)).length,
      totalApplications: applications.length,
      approvedApplications: countApplications(applications, "Approved"),
    },
  };
}

function volunteerDashboard() {
  const reports = reportsService.listAllReports();
  const applications = applicationsService.listAllApplications();

  return {
    role: ROLES.VOLUNTEER,
    stats: {
      pendingReports: countReports(reports, "Pending"),
      inProgressReports: countReports(reports, "In Progress"),
      rescuedReports: countReports(reports, "Rescued"),
      pendingApplications: countApplications(applications, "Pending"),
    },
  };
}

function shelterDashboard() {
  const reports = reportsService.listAllReports();
  const applications = applicationsService.listAllApplications();
  const animals = animalsService.listAllAnimals({ includeArchived: false });
  const users = usersService.listUsers();

  return {
    role: ROLES.SHELTER,
    stats: {
      totalAnimals: animals.length,
      availableAnimals: animals.filter((animal) => animalsService.isAvailableForApplications(animal)).length,
      activeReports: reports.filter((report) => REPORT_ACTIVE_STATUSES.includes(report.status)).length,
      pendingApplications: countApplications(applications, "Pending"),
      totalUsers: users.length,
    },
  };
}

function getDashboard(req, res) {
  const user = req.user;
  if (STAFF_ROLES.includes(user.role)) {
    return res.json(user.role === ROLES.SHELTER ? shelterDashboard() : volunteerDashboard());
  }
  return res.json(citizenDashboard(user));
}

module.exports = { getDashboard };
