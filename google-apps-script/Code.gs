/**
 * Google Apps Script Web App for updating Sheets
 * 
 * Instructions:
 * 1. Open your Google Sheet
 * 2. Go to Extensions > Apps Script
 * 3. Paste this code into Code.gs
 * 4. Click Deploy > New deployment
 * 5. Select type: Web app
 * 6. Description: "WB Tariffs API"
 * 7. Execute as: Me (your email)
 * 8. Who has access: Anyone (or Anyone with Google account)
 * 9. Click Deploy and copy the Web App URL
 */

function doPost(e) {
  try {
    // Parse the request body
    const requestBody = JSON.parse(e.postData.contents);
    const spreadsheetId = requestBody.spreadsheetId;
    const sheetName = requestBody.sheetName || 'stocks_coefs';
    const data = requestBody.data; // Expecting 2D array: [[header1, header2], [val1, val2]]
    
    if (!spreadsheetId) {
      throw new Error('spreadsheetId is required');
    }
    
    if (!data || !Array.isArray(data)) {
      throw new Error('data must be a 2D array');
    }
    
    // Open the spreadsheet
    const ss = SpreadsheetApp.openById(spreadsheetId);
    let sheet = ss.getSheetByName(sheetName);
    
    // Create sheet if it doesn't exist
    if (!sheet) {
      sheet = ss.insertSheet(sheetName);
    }
    
    // Clear existing content
    sheet.clear();
    
    // Write new data
    if (data.length > 0) {
      const numRows = data.length;
      const numCols = data[0].length;
      
      if (numCols > 0) {
        sheet.getRange(1, 1, numRows, numCols).setValues(data);
        
        // Optional: Format header row
        sheet.getRange(1, 1, 1, numCols).setFontWeight('bold').setBackground('#f3f3f3');
        
        // Auto-resize columns
        sheet.autoResizeColumns(1, numCols);
      }
    }
    
    return ContentService.createTextOutput(JSON.stringify({
      success: true,
      message: 'Sheet updated successfully',
      timestamp: new Date().toISOString()
    })).setMimeType(ContentService.MimeType.JSON);
    
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({
      success: false,
      error: error.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet(e) {
  return ContentService.createTextOutput(JSON.stringify({
    status: 'online',
    message: 'Send a POST request with data to update sheet'
  })).setMimeType(ContentService.MimeType.JSON);
}
