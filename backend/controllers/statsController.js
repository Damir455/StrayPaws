const animalsService = require("../services/animals");
const reportsService = require("../services/reports");
const usersService = require("../services/users");
const { REPORT_ACTIVE_STATUSES } = require("../constants");

/**
 * Public, aggregate-only platform statistics for the Home page.
 * No personal data is exposed - only counts.
 */
function getPublicStats(req, res) {
  const animals = animalsService.listAllAnimals({ includeArchived: false });
  const reports = reportsService.listAllReports();
  const users = usersService.listUsers();

  res.json({
    stats: {
      animalsRescued: reports.filter((report) => report.status === "Rescued").length,
      activeReports: reports.filter((report) => REPORT_ACTIVE_STATUSES.includes(report.status)).length,
      animalsAvailable: animals.filter((animal) => animalsService.isAvailableForApplications(animal))
        .length,
      animalsAdopted: animals.filter((animal) => animal.status === "Adopted").length,
      animalsInFosterCare: animals.filter((animal) => animal.status === "In Foster Care").length,
      communityMembers: users.length,
    },
  });
}

module.exports = { getPublicStats };
