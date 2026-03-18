// =============================================
//  Shri Ganesh Steels — Google Sheets Backend
//  Paste this entire file into Google Apps Script
//  Then Deploy > New Deployment > Web App
// =============================================

var SHEET_NAME_LEADS   = "Leads";
var SHEET_NAME_REVIEWS = "Reviews";

// ---------- GET handler ----------
function doGet(e) {
  var action = e.parameter.action;
  var ss = SpreadsheetApp.getActiveSpreadsheet();

  if (action === "get_reviews") {
    return jsonResponse(getReviews(ss));
  }
  if (action === "get_leads") {
    return jsonResponse(getLeads(ss));
  }
  if (action === "get_stats") {
    return jsonResponse(getStats(ss));
  }

  return jsonResponse({ error: "Unknown action" });
}

// ---------- POST handler ----------
function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    var ss   = SpreadsheetApp.getActiveSpreadsheet();

    if (data.type === "lead") {
      var id = saveLead(ss, data);
      return jsonResponse({ success: true, id: id });
    }
    if (data.type === "review") {
      var id = saveReview(ss, data);
      return jsonResponse({ success: true, id: id });
    }
    if (data.type === "update_status") {
      updateLeadStatus(ss, data.id, data.status);
      return jsonResponse({ success: true });
    }
    if (data.type === "delete_lead") {
      deleteRow(ss, SHEET_NAME_LEADS, data.id);
      return jsonResponse({ success: true });
    }
    if (data.type === "delete_review") {
      deleteRow(ss, SHEET_NAME_REVIEWS, data.id);
      return jsonResponse({ success: true });
    }

    return jsonResponse({ error: "Unknown type" });
  } catch (err) {
    return jsonResponse({ error: err.toString() });
  }
}

// ---------- Helpers ----------

function ensureLeadsSheet(ss) {
  var sheet = ss.getSheetByName(SHEET_NAME_LEADS);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME_LEADS);
    sheet.appendRow(["ID","Name","Email","Phone","Company","Enquiry Type","Message","Status","Date"]);
    sheet.getRange(1, 1, 1, 9).setFontWeight("bold").setBackground("#ff8c00").setFontColor("#ffffff");
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function ensureReviewsSheet(ss) {
  var sheet = ss.getSheetByName(SHEET_NAME_REVIEWS);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME_REVIEWS);
    sheet.appendRow(["ID","Name","Company","Rating","Text","Date"]);
    sheet.getRange(1, 1, 1, 6).setFontWeight("bold").setBackground("#1a1a2e").setFontColor("#ffffff");
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function saveLead(ss, data) {
  var sheet = ensureLeadsSheet(ss);
  var id    = Utilities.getUuid();
  var date  = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "dd/MM/yyyy HH:mm");
  sheet.appendRow([id, data.name, data.email, data.phone, data.company || "", data.inquiry_type, data.message, "new", date]);
  // Notify via email (optional — comment out if not needed)
  try {
    MailApp.sendEmail({
      to: "parveengarg310@gmail.com",
      subject: "New Lead: " + data.name + " (" + data.inquiry_type + ")",
      body: "Name: " + data.name + "\nEmail: " + data.email + "\nPhone: " + data.phone +
            "\nCompany: " + (data.company || "—") + "\nType: " + data.inquiry_type +
            "\nMessage:\n" + data.message
    });
  } catch(e) { /* ignore email errors */ }
  return id;
}

function saveReview(ss, data) {
  var sheet = ensureReviewsSheet(ss);
  var id    = Utilities.getUuid();
  var date  = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "dd/MM/yyyy");
  sheet.appendRow([id, data.name, data.company || "", data.rating, data.text, date]);
  return id;
}

function getLeads(ss) {
  var sheet = ss.getSheetByName(SHEET_NAME_LEADS);
  if (!sheet || sheet.getLastRow() <= 1) return [];
  var rows = sheet.getDataRange().getValues();
  var leads = [];
  for (var i = 1; i < rows.length; i++) {
    leads.push({ id: rows[i][0], name: rows[i][1], email: rows[i][2], phone: rows[i][3],
                 company: rows[i][4], inquiry_type: rows[i][5], message: rows[i][6],
                 status: rows[i][7], date: rows[i][8] });
  }
  return leads.reverse();
}

function getReviews(ss) {
  var sheet = ss.getSheetByName(SHEET_NAME_REVIEWS);
  if (!sheet || sheet.getLastRow() <= 1) return [];
  var rows = sheet.getDataRange().getValues();
  var reviews = [];
  for (var i = 1; i < rows.length; i++) {
    reviews.push({ id: rows[i][0], name: rows[i][1], company: rows[i][2],
                   rating: rows[i][3], text: rows[i][4], date: rows[i][5] });
  }
  return reviews.reverse();
}

function getStats(ss) {
  var leadsSheet   = ss.getSheetByName(SHEET_NAME_LEADS);
  var reviewsSheet = ss.getSheetByName(SHEET_NAME_REVIEWS);

  var totalLeads = 0, newLeads = 0;
  if (leadsSheet && leadsSheet.getLastRow() > 1) {
    var lRows = leadsSheet.getDataRange().getValues();
    totalLeads = lRows.length - 1;
    for (var i = 1; i < lRows.length; i++) { if (lRows[i][7] === "new") newLeads++; }
  }

  var totalReviews = 0, avgRating = "–";
  if (reviewsSheet && reviewsSheet.getLastRow() > 1) {
    var rRows  = reviewsSheet.getDataRange().getValues();
    totalReviews = rRows.length - 1;
    var sum = 0;
    for (var j = 1; j < rRows.length; j++) { sum += Number(rRows[j][3]) || 0; }
    avgRating = totalReviews > 0 ? (sum / totalReviews).toFixed(1) : "–";
  }

  return { totalLeads: totalLeads, newLeads: newLeads, totalReviews: totalReviews, avgRating: avgRating };
}

function updateLeadStatus(ss, id, status) {
  var sheet = ss.getSheetByName(SHEET_NAME_LEADS);
  if (!sheet) return;
  var rows = sheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (rows[i][0] === id) { sheet.getRange(i + 1, 8).setValue(status); return; }
  }
}

function deleteRow(ss, sheetName, id) {
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) return;
  var rows = sheet.getDataRange().getValues();
  for (var i = 1; i < rows.length; i++) {
    if (rows[i][0] === id) { sheet.deleteRow(i + 1); return; }
  }
}

function jsonResponse(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
