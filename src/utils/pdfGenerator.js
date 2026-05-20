import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export async function exportTimetableToPDF(table, className, section, config) {
    const doc = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: "a4"
    });

    if (!config || !config.slots) {
        console.error("PDF Export: Config is missing");
        return;
    }

    const workingDays = config.workingDays || 5;
    const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].slice(0, workingDays);
    const slots = config.slots;

    // Title
    doc.setFontSize(22);
    doc.setTextColor(30, 41, 59); // slate-800
    doc.text(`${className}`, 14, 20);
    
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139); // slate-500
    doc.text(`Section: ${section} | Generated on: ${new Date().toLocaleDateString()}`, 14, 26);

    // Prepare table head
    const head = [['DAY', ...slots.map((s, i) => s.type === 'session' ? (s.name || `S${i+1}`) : (s.name || s.type.toUpperCase()))]];

    // Prepare table body
    const body = days.map((day, dIdx) => {
        const row = [day];
        slots.forEach((slot, sIdx) => {
            const cell = table[dIdx]?.[sIdx];
            if (slot.type !== 'session') {
                row.push(slot.name || slot.type.toUpperCase());
            } else {
                row.push(cell ? `${cell.name}\n(${cell.facultyName || "TBD"})` : "FREE");
            }
        });
        return row;
    });

    autoTable(doc, {
        startY: 32,
        head: head,
        body: body,
        theme: 'grid',
        headStyles: {
            fillColor: [15, 23, 42], // slate-900
            textColor: 255,
            fontSize: 9,
            halign: 'center'
        },
        columnStyles: {
            0: { fontStyle: 'bold', fillColor: [248, 250, 252], width: 25 }
        },
        styles: {
            fontSize: 7,
            cellPadding: 4,
            halign: 'center',
            valign: 'middle',
            overflow: 'linebreak'
        },
        didParseCell: function(data) {
            // Highlight non-session slots (Breaks/Lunch)
            const slot = slots[data.column.index - 1]; // -1 because index 0 is DAY
            if (data.section === 'body' && slot && slot.type !== 'session') {
                data.cell.styles.fillColor = [248, 250, 252];
                data.cell.styles.textColor = [148, 163, 184];
                data.cell.styles.fontStyle = 'bold';
            }
        }
    });

    doc.save(`Timetable_${className}_${section}.pdf`);
}
