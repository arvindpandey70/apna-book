import React, { useState, useEffect } from "react";
import { Printer } from "lucide-react";

const GSTCreditNote: React.FC = () => {

    const company_id = localStorage.getItem("company_id");
    const owner_type = localStorage.getItem("supplier");
    const owner_id = localStorage.getItem("employee_id");

    // Financial Year Months
    const months = [
        "Apr", "May", "Jun", "Jul", "Aug", "Sep",
        "Oct", "Nov", "Dec", "Jan", "Feb", "Mar",
    ];

    // Credit Note Ledgers
    const [intraSalesLedgers, setIntraSalesLedgers] = useState<any[]>([]);
    const [interSalesLedgers, setInterSalesLedgers] = useState<any[]>([]);
    const [igstLedgers, setIgstLedgers] = useState<any[]>([]);
    const [cgstLedgers, setCgstLedgers] = useState<any[]>([]);
    const [sgstLedgers, setSgstLedgers] = useState<any[]>([]);
    const [monthlyData, setMonthlyData] = useState<any>({});


    // ================================
    // Fetch Credit Note Ledgers
    // ================================
    useEffect(() => {

        if (!company_id || !owner_type || !owner_id) return;

        const fetchCreditNoteLedgers = async () => {
            try {

                const res = await fetch(
                    `${import.meta.env.VITE_API_URL}/api/gst-assessment/credit-note?company_id=${company_id}&owner_type=${owner_type}&owner_id=${owner_id}`
                );

                const data = await res.json();

                if (data.success) {
                    setIntraSalesLedgers(data.data.ledgers.intraSales || []);
                    setInterSalesLedgers(data.data.ledgers.interSales || []);
                    setIgstLedgers(data.data.ledgers.igst || []);
                    setCgstLedgers(data.data.ledgers.cgst || []);
                    setSgstLedgers(data.data.ledgers.sgst || []);
                    setMonthlyData(data.data.monthlyData || {});
                }

            } catch (err) {
                console.error("Credit Note Ledger Fetch Error:", err);
            }
        };

        fetchCreditNoteLedgers();

    }, [company_id, owner_type, owner_id]);

    const hasLedgerValue = (sectionKey: string, ledgerId: any) =>
        months.some((month) => Number(monthlyData[month]?.[sectionKey]?.[ledgerId] || 0) !== 0);

    const visibleIntraSalesLedgers = intraSalesLedgers.filter((ledger) =>
        hasLedgerValue("intraSales", ledger.id)
    );
    const visibleInterSalesLedgers = interSalesLedgers.filter((ledger) =>
        hasLedgerValue("interSales", ledger.id)
    );
    const visibleCgstLedgers = cgstLedgers.filter((ledger) =>
        hasLedgerValue("cgst", ledger.id)
    );
    const visibleSgstLedgers = sgstLedgers.filter((ledger) =>
        hasLedgerValue("sgst", ledger.id)
    );
    const visibleIgstLedgers = igstLedgers.filter((ledger) =>
        hasLedgerValue("igst", ledger.id)
    );

    return (
        <>

            <div className="flex justify-end mb-4 print:hidden">
                <button
                    onClick={() => window.print()}
                    className="flex items-center gap-2 px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700 transition"
                >
                    <Printer size={18} />
                </button>
            </div>

            {/* ================= Credit Note Table ================= */}

            <div className="mt-6 overflow-x-auto shadow-lg rounded-lg bg-white">

                <table className="w-full border-collapse text-center text-sm">

                    {/* ================= HEADER ================= */}

                    <thead className="bg-gray-800 text-white">

                        {/* Row 1 */}
                        <tr>

                            {/* Month */}
                            <th
                                rowSpan={2}
                                className="border border-gray-600 px-3 py-2"
                            >
                                Month
                            </th>


                            {/* Intra State Credit Note Group */}
                            <th
                                colSpan={(visibleIntraSalesLedgers.length || 1) + 1}
                                className="border border-gray-600 px-3 py-2"
                            >
                                Credit Note (Intra State)
                            </th>

                            {/* Inter State Credit Note Group */}
                            <th
                                colSpan={(visibleInterSalesLedgers.length || 1) + 1}
                                className="border border-gray-600 px-3 py-2"
                            >
                                Credit Note (Inter State)
                            </th>

                        </tr>


                        {/* Row 2 */}
                        <tr>

                            {/* Intra Sales Ledgers */}
                            {visibleIntraSalesLedgers.length > 0 ? (
                                visibleIntraSalesLedgers.map((ledger) => (
                                    <th
                                        key={ledger.id}
                                        className="border border-gray-600 px-3 py-2 whitespace-nowrap"
                                    >
                                        {ledger.name}
                                    </th>
                                ))
                            ) : (
                                <th className="border border-gray-600 px-3 py-2">-</th>
                            )}
                            {/* Intra Sales Total */}
                            <th className="border border-gray-600 px-3 py-2 font-semibold">
                                Total
                            </th>

                            {/* Inter Sales Ledgers */}
                            {visibleInterSalesLedgers.length > 0 ? (
                                visibleInterSalesLedgers.map((ledger) => (
                                    <th
                                        key={ledger.id}
                                        className="border border-gray-600 px-3 py-2 whitespace-nowrap"
                                    >
                                        {ledger.name}
                                    </th>
                                ))
                            ) : (
                                <th className="border border-gray-600 px-3 py-2">-</th>
                            )}
                            {/* Inter Sales Total */}
                            <th className="border border-gray-600 px-3 py-2 font-semibold">
                                Total
                            </th>

                        </tr>
                    </thead>
                    {/* ================= BODY ================= */}

                    <tbody>

                        {months.map((month) => {
                            const mData = monthlyData[month] || {};
                            const intraData = mData.intraSales || {};
                            const interData = mData.interSales || {};

                            return (
                                <tr key={month} className="odd:bg-white even:bg-gray-50 hover:bg-gray-200 transition-colors">

                                    {/* Month */}
                                    <td className="border border-gray-300 px-3 py-2 font-medium">
                                        {month}
                                    </td>


                                    {/* Intra Sales Columns */}
                                    {visibleIntraSalesLedgers.length > 0 ? (
                                        visibleIntraSalesLedgers.map((ledger) => {
                                            const val = intraData[ledger.id] ? Number(intraData[ledger.id]) : 0;
                                            return (
                                                <td
                                                    key={ledger.id}
                                                    className="border border-gray-300 px-3 py-2"
                                                >
                                                    {val ? val.toFixed(2) : ""}
                                                </td>
                                            )
                                        })
                                    ) : (
                                        <td className="border border-gray-300 px-3 py-2">-</td>
                                    )}
                                    {/* Intra Sales Total */}
                                    <td className="border border-gray-300 px-3 py-2 font-semibold bg-gray-100">
                                        {mData.totalIntraSales ? Number(mData.totalIntraSales).toFixed(2) : ""}
                                    </td>

                                    {/* Inter Sales Columns */}
                                    {visibleInterSalesLedgers.length > 0 ? (
                                        visibleInterSalesLedgers.map((ledger) => {
                                            const val = interData[ledger.id] ? Number(interData[ledger.id]) : 0;
                                            return (
                                                <td
                                                    key={ledger.id}
                                                    className="border border-gray-300 px-3 py-2"
                                                >
                                                    {val ? val.toFixed(2) : ""}
                                                </td>
                                            )
                                        })
                                    ) : (
                                        <td className="border border-gray-300 px-3 py-2">-</td>
                                    )}
                                    {/* Inter Sales Total */}
                                    <td className="border border-gray-300 px-3 py-2 font-semibold bg-gray-100">
                                        {mData.totalInterSales ? Number(mData.totalInterSales).toFixed(2) : ""}
                                    </td>

                                </tr>
                            );
                        })}

                    </tbody>

                    {/* ================= FOOTER ================= */}
                    <tfoot className="bg-gray-800 text-white font-bold">
                        <tr>
                            <td className="border border-gray-600 px-3 py-2">Grand Total</td>

                            {/* Intra Sales Vertical Totals */}
                            {visibleIntraSalesLedgers.length > 0 ? (
                                visibleIntraSalesLedgers.map((ledger) => {
                                    const total = months.reduce((acc, month) => {
                                        const val = monthlyData[month]?.intraSales?.[ledger.id] || 0;
                                        return acc + Number(val);
                                    }, 0);
                                    return (
                                        <td key={ledger.id} className="border border-gray-600 px-3 py-2">
                                            {total ? total.toFixed(2) : ""}
                                        </td>
                                    );
                                })
                            ) : (
                                <td className="border border-gray-600 px-3 py-2">-</td>
                            )}
                            {/* Grand Total Intra */}
                            <td className="border border-gray-600 px-3 py-2">
                                {(() => {
                                    const total = months.reduce((acc, month) => acc + (Number(monthlyData[month]?.totalIntraSales) || 0), 0);
                                    return total ? total.toFixed(2) : "";
                                })()}
                            </td>

                            {/* Inter Sales Vertical Totals */}
                            {visibleInterSalesLedgers.length > 0 ? (
                                visibleInterSalesLedgers.map((ledger) => {
                                    const total = months.reduce((acc, month) => {
                                        const val = monthlyData[month]?.interSales?.[ledger.id] || 0;
                                        return acc + Number(val);
                                    }, 0);
                                    return (
                                        <td key={ledger.id} className="border border-gray-600 px-3 py-2">
                                            {total ? total.toFixed(2) : ""}
                                        </td>
                                    );
                                })
                            ) : (
                                <td className="border border-gray-600 px-3 py-2">-</td>
                            )}
                            {/* Grand Total Inter */}
                            <td className="border border-gray-600 px-3 py-2">
                                {(() => {
                                    const total = months.reduce((acc, month) => acc + (Number(monthlyData[month]?.totalInterSales) || 0), 0);
                                    return total ? total.toFixed(2) : "";
                                })()}
                            </td>

                        </tr>
                    </tfoot>

                </table>
            </div>


            {/* ================= Credit Note Tax Detail ================= */}

            <div className="mt-10 mb-10 overflow-x-auto shadow-lg rounded-lg bg-white">

                <h2 className="text-xl font-semibold p-4 text-center bg-gray-50 border-b">
                    Credit Note Tax Detail
                </h2>

                <table className="w-full border-collapse text-center text-sm">

                    {/* ================= HEADER ================= */}

                    <thead className="bg-gray-800 text-white">

                        {/* Row 1 */}
                        <tr>

                            {/* Month */}
                            <th
                                rowSpan={2}
                                className="border border-gray-600 px-3 py-2"
                            >
                                Month
                            </th>


                            {/* CGST Group */}
                            <th
                                colSpan={(visibleCgstLedgers.length || 1) + 1}
                                className="border border-gray-600 px-3 py-2"
                            >
                                CGST
                            </th>


                            {/* SGST Group */}
                            <th
                                colSpan={(visibleSgstLedgers.length || 1) + 1}
                                className="border border-gray-600 px-3 py-2"
                            >
                                SGST
                            </th>

                        </tr>


                        {/* Row 2 */}
                        <tr>

                            {/* CGST Ledgers */}
                            {visibleCgstLedgers.length > 0 ? (
                                visibleCgstLedgers.map((ledger) => (
                                    <th
                                        key={ledger.id}
                                        className="border border-gray-600 px-3 py-2 whitespace-nowrap"
                                    >
                                        {ledger.name}
                                    </th>
                                ))
                            ) : (
                                <th className="border border-gray-600 px-3 py-2">-</th>
                            )}


                            {/* CGST Total */}
                            <th className="border border-gray-600 px-3 py-2 font-semibold">
                                Total
                            </th>


                            {/* SGST Ledgers */}
                            {visibleSgstLedgers.length > 0 ? (
                                visibleSgstLedgers.map((ledger) => (
                                    <th
                                        key={ledger.id}
                                        className="border border-gray-600 px-3 py-2 whitespace-nowrap"
                                    >
                                        {ledger.name}
                                    </th>
                                ))
                            ) : (
                                <th className="border border-gray-600 px-3 py-2">-</th>
                            )}


                            {/* SGST Total */}
                            <th className="border border-gray-600 px-3 py-2 font-semibold">
                                Total
                            </th>

                        </tr>

                    </thead>


                    {/* ================= BODY ================= */}

                    <tbody>

                        {months.map((month) => {
                            const mData = monthlyData[month] || {};
                            const cData = mData.cgst || {};
                            const sData = mData.sgst || {};
                            return (
                                <tr key={month} className="odd:bg-white even:bg-gray-50 hover:bg-gray-200 transition-colors">

                                    {/* Month */}
                                    <td className="border border-gray-300 px-3 py-2 font-medium">
                                        {month}
                                    </td>
                                    {/* CGST Columns */}
                                    {visibleCgstLedgers.length > 0 ? (
                                        visibleCgstLedgers.map((ledger) => {
                                            const val = cData[ledger.id] ? Number(cData[ledger.id]) : 0;
                                            return (
                                                <td
                                                    key={ledger.id}
                                                    className="border border-gray-300 px-3 py-2"
                                                >
                                                    {val ? val.toFixed(2) : ""}
                                                </td>
                                            )
                                        })
                                    ) : (
                                        <td className="border border-gray-300 px-3 py-2">-</td>
                                    )}
                                    {/* CGST Total */}
                                    <td className="border border-gray-300 px-3 py-2 font-semibold bg-gray-100">
                                        {mData.totalCGST ? Number(mData.totalCGST).toFixed(2) : ""}
                                    </td>
                                    {/* SGST Columns */}
                                    {visibleSgstLedgers.length > 0 ? (
                                        visibleSgstLedgers.map((ledger) => {
                                            const val = sData[ledger.id] ? Number(sData[ledger.id]) : 0;
                                            return (
                                                <td
                                                    key={ledger.id}
                                                    className="border border-gray-300 px-3 py-2"
                                                >
                                                    {val ? val.toFixed(2) : ""}
                                                </td>
                                            )
                                        })
                                    ) : (
                                        <td className="border border-gray-300 px-3 py-2">-</td>
                                    )}
                                    {/* SGST Total */}
                                    <td className="border border-gray-300 px-3 py-2 font-semibold bg-gray-100">
                                        {mData.totalSGST ? Number(mData.totalSGST).toFixed(2) : ""}
                                    </td>
                                </tr>
                            )
                        })}
                    </tbody>

                    {/* ================= FOOTER ================= */}
                    <tfoot className="bg-gray-800 text-white font-bold">
                        <tr>
                            <td className="border border-gray-600 px-3 py-2">Grand Total</td>

                            {/* CGST Vertical Totals */}
                            {visibleCgstLedgers.length > 0 ? (
                                visibleCgstLedgers.map((ledger) => {
                                    const total = months.reduce((acc, month) => {
                                        const val = monthlyData[month]?.cgst?.[ledger.id] || 0;
                                        return acc + Number(val);
                                    }, 0);
                                    return (
                                        <td key={ledger.id} className="border border-gray-600 px-3 py-2">
                                            {total ? total.toFixed(2) : ""}
                                        </td>
                                    );
                                })
                            ) : (
                                <td className="border border-gray-600 px-3 py-2">-</td>
                            )}

                            {/* Total CGST Grand Total */}
                            <td className="border border-gray-600 px-3 py-2">
                                {(() => {
                                    const total = months.reduce((acc, month) => acc + (monthlyData[month]?.totalCGST || 0), 0);
                                    return total ? total.toFixed(2) : "";
                                })()}
                            </td>


                            {/* SGST Vertical Totals */}
                            {visibleSgstLedgers.length > 0 ? (
                                visibleSgstLedgers.map((ledger) => {
                                    const total = months.reduce((acc, month) => {
                                        const val = monthlyData[month]?.sgst?.[ledger.id] || 0;
                                        return acc + Number(val);
                                    }, 0);
                                    return (
                                        <td key={ledger.id} className="border border-gray-600 px-3 py-2">
                                            {total ? total.toFixed(2) : ""}
                                        </td>
                                    );
                                })
                            ) : (
                                <td className="border border-gray-600 px-3 py-2">-</td>
                            )}

                            {/* Total SGST Grand Total */}
                            <td className="border border-gray-600 px-3 py-2">
                                {(() => {
                                    const total = months.reduce((acc, month) => acc + (monthlyData[month]?.totalSGST || 0), 0);
                                    return total ? total.toFixed(2) : "";
                                })()}
                            </td>

                        </tr>
                    </tfoot>

                </table>

            </div>

            {/* ================= IGST Detail ================= */}

            <div className="mt-10 mb-10 overflow-x-auto shadow-lg rounded-lg bg-white">

                <h2 className="text-xl font-semibold p-4 text-center bg-gray-50 border-b">
                    IGST Detail
                </h2>

                <table className="w-full border-collapse text-center text-sm">

                    {/* ================= HEADER ================= */}

                    <thead className="bg-gray-800 text-white">

                        {/* Row 1 */}
                        <tr>

                            {/* Month */}
                            <th
                                rowSpan={2}
                                className="border border-gray-600 px-3 py-2"
                            >
                                Month
                            </th>


                            {/* IGST Group */}
                            <th
                                colSpan={visibleIgstLedgers.length || 1}
                                className="border border-gray-600 px-3 py-2"
                            >
                                IGST
                            </th>


                            {/* Total IGST */}
                            <th
                                rowSpan={2}
                                className="border border-gray-600 px-3 py-2"
                            >
                                Total (IGST)
                            </th>

                            {/* Tax Summary Group */}
                            <th
                                colSpan={4}
                                className="border border-gray-600 px-3 py-2"
                            >
                                Total (cgst,sgst,igst) 
                            </th>

                        </tr>


                        {/* Row 2 */}
                        <tr>

                            {/* IGST Ledgers */}
                            {visibleIgstLedgers.length > 0 ? (
                                visibleIgstLedgers.map((ledger) => (
                                    <th
                                        key={ledger.id}
                                        className="border border-gray-600 px-3 py-2 whitespace-nowrap"
                                    >
                                        {ledger.name}
                                    </th>
                                ))
                            ) : (
                                <th className="border border-gray-600 px-3 py-2">-</th>
                            )}

                            {/* Tax Summary Headers */}
                            <th className="border border-gray-600 px-3 py-2">CGST</th>
                            <th className="border border-gray-600 px-3 py-2">SGST</th>
                            <th className="border border-gray-600 px-3 py-2">IGST</th>
                            <th className="border border-gray-600 px-3 py-2">Total</th>

                        </tr>
                    </thead>
                    {/* ================= BODY ================= */}

                    <tbody>

                        {months.map((month) => {
                            const mData = monthlyData[month] || {};
                            const iData = mData.igst || {};

                            return (
                                <tr key={month} className="odd:bg-white even:bg-gray-50 hover:bg-gray-200 transition-colors">

                                    {/* Month */}
                                    <td className="border border-gray-300 px-3 py-2 font-medium">
                                        {month}
                                    </td>


                                    {/* IGST Columns */}
                                    {visibleIgstLedgers.length > 0 ? (
                                        visibleIgstLedgers.map((ledger) => {
                                            const val = iData[ledger.id] ? Number(iData[ledger.id]) : 0;
                                            return (
                                                <td
                                                    key={ledger.id}
                                                    className="border border-gray-300 px-3 py-2"
                                                >
                                                    {val ? val.toFixed(2) : ""}
                                                </td>
                                            )
                                        })
                                    ) : (
                                        <td className="border border-gray-300 px-3 py-2">-</td>
                                    )}


                                    {/* Total IGST */}
                                    <td className="border border-gray-300 px-3 py-2 font-semibold bg-gray-100">
                                        {mData.totalIGST ? Number(mData.totalIGST).toFixed(2) : ""}
                                    </td>

                                    {/* Tax Summary Columns */}
                                    <td className="border border-gray-300 px-3 py-2">
                                        {mData.totalCGST ? Number(mData.totalCGST).toFixed(2) : ""}
                                    </td>
                                    <td className="border border-gray-300 px-3 py-2">
                                        {mData.totalSGST ? Number(mData.totalSGST).toFixed(2) : ""}
                                    </td>
                                    <td className="border border-gray-300 px-3 py-2">
                                        {mData.totalIGST ? Number(mData.totalIGST).toFixed(2) : ""}
                                    </td>
                                    <td className="border border-gray-300 px-3 py-2 font-bold bg-gray-100">
                                        {(() => {
                                            const total = (Number(mData.totalCGST) || 0) + (Number(mData.totalSGST) || 0) + (Number(mData.totalIGST) || 0);
                                            return total ? total.toFixed(2) : "";
                                        })()}
                                    </td>

                                </tr>
                            );
                        })}

                    </tbody>

                    {/* ================= FOOTER ================= */}
                    <tfoot className="bg-gray-800 text-white font-bold">
                        <tr>
                            <td className="border border-gray-600 px-3 py-2">Grand Total</td>

                            {/* IGST Vertical Totals */}
                            {visibleIgstLedgers.length > 0 ? (
                                visibleIgstLedgers.map((ledger) => {
                                    const total = months.reduce((acc, month) => {
                                        const val = monthlyData[month]?.igst?.[ledger.id] || 0;
                                        return acc + Number(val);
                                    }, 0);
                                    return (
                                        <td key={ledger.id} className="border border-gray-600 px-3 py-2">
                                            {total ? total.toFixed(2) : ""}
                                        </td>
                                    );
                                })
                            ) : (
                                <td className="border border-gray-600 px-3 py-2">-</td>
                            )}

                            {/* Total IGST Grand Total */}
                            <td className="border border-gray-600 px-3 py-2">
                                {(() => {
                                    const total = months.reduce((acc, month) => acc + (monthlyData[month]?.totalIGST || 0), 0);
                                    return total ? total.toFixed(2) : "";
                                })()}
                            </td>

                            {/* Tax Summary Vertical Totals */}
                            {/* CGST */}
                            <td className="border border-gray-600 px-3 py-2">
                                {(() => {
                                    const total = months.reduce((acc, month) => acc + (Number(monthlyData[month]?.totalCGST) || 0), 0);
                                    return total ? total.toFixed(2) : "";
                                })()}
                            </td>
                            {/* SGST */}
                            <td className="border border-gray-600 px-3 py-2">
                                {(() => {
                                    const total = months.reduce((acc, month) => acc + (Number(monthlyData[month]?.totalSGST) || 0), 0);
                                    return total ? total.toFixed(2) : "";
                                })()}
                            </td>
                            {/* IGST */}
                            <td className="border border-gray-600 px-3 py-2">
                                {(() => {
                                    const total = months.reduce((acc, month) => acc + (Number(monthlyData[month]?.totalIGST) || 0), 0);
                                    return total ? total.toFixed(2) : "";
                                })()}
                            </td>
                            {/* Grand Tax Total */}
                            <td className="border border-gray-600 px-3 py-2 text-yellow-500">
                                {(() => {
                                    const total = months.reduce((acc, month) => {
                                        const mData = monthlyData[month] || {};
                                        const rowTotal = (Number(mData.totalCGST) || 0) + (Number(mData.totalSGST) || 0) + (Number(mData.totalIGST) || 0);
                                        return acc + rowTotal;
                                    }, 0);
                                    return total ? total.toFixed(2) : "";
                                })()}
                            </td>

                        </tr>
                    </tfoot>

                </table>
            </div>
        </>
    );
};

export default GSTCreditNote;
