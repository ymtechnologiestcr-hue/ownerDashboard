import { useState, useEffect } from "react";
import {
  Box,
  Typography,
  Card,
  CardContent,
  Paper,
  Tabs,
  Tab,
  Button,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  CircularProgress,
  Stack,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  IconButton,
  Collapse,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  Alert,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import DirectionsCarOutlinedIcon from "@mui/icons-material/DirectionsCarOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import PictureAsPdfOutlinedIcon from "@mui/icons-material/PictureAsPdfOutlined";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import KeyboardArrowUpIcon from "@mui/icons-material/KeyboardArrowUp";
import axios from "../utils/axiosInstance";
import { exportToExcel, exportToPdf } from "../utils/reportExportUtils";

export default function Drivers() {
  const [activeTab, setActiveTab] = useState<"overview" | "vehicleHistory">("overview");
  const [loading, setLoading] = useState(false);

  const todayStr = new Date().toISOString().split("T")[0];
  const [startDate, setStartDate] = useState(todayStr);
  const [endDate, setEndDate] = useState(todayStr);

  const [summary, setSummary] = useState({
    totalDrivers: 0,
    activeToday: 0,
    deliveredToday: 0,
    inHandToday: 0,
  });

  const [drivers, setDrivers] = useState<any[]>([]);
  const [vehicleHistory, setVehicleHistory] = useState<any[]>([]);
  const [expandedRows, setExpandedRows] = useState<Record<number, boolean>>({});

  const toggleRow = (id: number) => {
    setExpandedRows((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const driversWithDetails = drivers.filter(
    (d) => (d.deliveries && d.deliveries.length > 0) || (d.inHands && d.inHands.length > 0)
  );

  const isAllExpanded =
    driversWithDetails.length > 0 &&
    driversWithDetails.every((d) => expandedRows[d.id]);

  const handleToggleAll = () => {
    if (isAllExpanded) {
      setExpandedRows({});
    } else {
      const nextState: Record<number, boolean> = {};
      driversWithDetails.forEach((d) => {
        nextState[d.id] = true;
      });
      setExpandedRows(nextState);
    }
  };

  const driversWithDeliveriesCount = drivers.filter(
    (d) => (d.totalDelivered || 0) > 0 || (d.deliveries && d.deliveries.length > 0)
  ).length;

  // Add Vehicle Modal
  const initialAddForm = {
    vehicleNumber: "",
    vehicleType: "TRUCK",
    driverId: "",
    pollutionExpiry: "",
    fitnessExpiry: "",
    explosivesExpiry: "",
    insuranceExpiry: "",
  };
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [addForm, setAddForm] = useState(initialAddForm);
  const [addingVehicle, setAddingVehicle] = useState(false);
  const [addError, setAddError] = useState("");

  // Edit Vehicle Modal
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<any>(null);
  const [editForm, setEditForm] = useState({
    vehicleNumber: "",
    vehicleType: "TRUCK",
    driverId: "",
    pollutionExpiry: "",
    fitnessExpiry: "",
    explosivesExpiry: "",
    insuranceExpiry: "",
  });
  const [savingVehicle, setSavingVehicle] = useState(false);
  const [editError, setEditError] = useState("");

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await axios.get("/owner/drivers/management", {
        params: { startDate, endDate },
      });
      if (res.data?.success) {
        setSummary(res.data.summary);
        setDrivers(res.data.data.drivers || []);
        setVehicleHistory(res.data.data.vehicleHistory || []);
      }
    } catch (err) {
      console.error("Fetch driver management error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [startDate, endDate]);

  const handleOpenAddVehicle = () => {
    setAddForm(initialAddForm);
    setAddError("");
    setAddModalOpen(true);
  };

  const handleSaveNewVehicle = async () => {
    const normNumber = addForm.vehicleNumber.trim().toUpperCase();
    if (!normNumber) {
      setAddError("Vehicle registration number is required (e.g. KL08BH3456)");
      return;
    }
    try {
      setAddingVehicle(true);
      setAddError("");
      const payload = {
        vehicleNumber: normNumber,
        vehicleType: addForm.vehicleType || null,
        driverId: addForm.driverId ? Number(addForm.driverId) : null,
        pollutionExpiry: addForm.pollutionExpiry || null,
        fitnessExpiry: addForm.fitnessExpiry || null,
        explosivesExpiry: addForm.explosivesExpiry || null,
        insuranceExpiry: addForm.insuranceExpiry || null,
      };
      const res = await axios.post("/owner/vehicles", payload);
      if (res.data?.success) {
        setAddModalOpen(false);
        setAddForm(initialAddForm);
        await fetchData();
      } else {
        setAddError(res.data?.message || "Failed to add vehicle");
      }
    } catch (err: any) {
      console.error("Failed to add vehicle:", err);
      setAddError(err.response?.data?.message || "Failed to add vehicle. Please check details.");
    } finally {
      setAddingVehicle(false);
    }
  };

  const handleOpenEditVehicle = (veh: any) => {
    setSelectedVehicle(veh);
    setEditError("");
    setEditForm({
      vehicleNumber: veh.vehicleNumber || "",
      vehicleType: veh.vehicleType || "TRUCK",
      driverId: veh.driverId ? String(veh.driverId) : "",
      pollutionExpiry: veh.pollutionExpiry || "",
      fitnessExpiry: veh.fitnessExpiry || "",
      explosivesExpiry: veh.explosivesExpiry || "",
      insuranceExpiry: veh.insuranceExpiry || "",
    });
    setEditModalOpen(true);
  };

  const handleSaveVehicle = async () => {
    if (!selectedVehicle) return;
    const normNumber = editForm.vehicleNumber.trim().toUpperCase();
    if (!normNumber) {
      setEditError("Vehicle registration number is required");
      return;
    }
    try {
      setSavingVehicle(true);
      setEditError("");
      const payload = {
        vehicleNumber: normNumber,
        vehicleType: editForm.vehicleType || null,
        driverId: editForm.driverId ? Number(editForm.driverId) : null,
        pollutionExpiry: editForm.pollutionExpiry || null,
        fitnessExpiry: editForm.fitnessExpiry || null,
        explosivesExpiry: editForm.explosivesExpiry || null,
        insuranceExpiry: editForm.insuranceExpiry || null,
      };

      if (selectedVehicle.vehicleId) {
        await axios.put(`/owner/vehicles/${selectedVehicle.vehicleId}`, payload);
      } else if (selectedVehicle.driverId) {
        await axios.put(`/owner/drivers/${selectedVehicle.driverId}/vehicle-documents`, payload);
      }
      setEditModalOpen(false);
      await fetchData();
    } catch (err: any) {
      console.error("Failed to update vehicle:", err);
      setEditError(err.response?.data?.message || "Failed to update vehicle details.");
    } finally {
      setSavingVehicle(false);
    }
  };

  const getDocStatusChip = (status: string) => {
    if (status === "Valid") {
      return <Chip label="Valid" size="small" sx={{ bgcolor: "#dcfce7", color: "#15803d", fontWeight: 700 }} />;
    }
    if (status === "Expiring Soon") {
      return <Chip label="Expiring Soon" size="small" sx={{ bgcolor: "#fef3c7", color: "#b45309", fontWeight: 700 }} />;
    }
    return <Chip label="Expired" size="small" sx={{ bgcolor: "#fee2e2", color: "#b91c1c", fontWeight: 700 }} />;
  };

  const handleExportExcel = () => {
    const sheets: any[] = [];
    if (activeTab === "overview") {
      sheets.push({
        sheetName: "Driver Operations",
        headers: ["Delivery Agent Name", "Total Delivered", "Delivered System Updated", "Total In Hand", "In Hand System Updated", "Status (Daily Allocation)"],
        data: drivers.map((d) => [
          d.name,
          d.totalDelivered,
          d.totalSystemUpdated,
          d.totalInHand,
          d.totalSystemInHand,
          d.status === "ACTIVE" ? "Active (Allocated)" : "Inactive (No Allocation)"
        ]),
      });
    } else {
      sheets.push({
        sheetName: "Vehicle History",
        headers: ["Delivery Agent Name", "Vehicle Number", "Pollution Expiry (PUC)", "Fitness / Test Expiry", "Explosives Licence Expiry", "Document Status"],
        data: vehicleHistory.map((v) => [
          v.driverName,
          v.vehicleNumber,
          v.pollutionExpiry,
          v.fitnessExpiry,
          v.explosivesExpiry,
          v.documentStatus
        ]),
      });
    }
    exportToExcel({ filename: `Driver_Management_${activeTab}_${todayStr}.xlsx`, sheets });
  };

  const handleExportPdf = () => {
    if (activeTab === "overview") {
      exportToPdf({
        filename: `Driver_Operations_${todayStr}.pdf`,
        title: "Driver Management – Operational Overview",
        subtitle: "Item-wise Deliveries, In-Hand Cylinders & SDMS Update Reconciliation",
        dateRange: `${startDate} to ${endDate}`,
        headers: ["Driver Name", "Delivered Qty", "System Updated", "In-Hand Qty", "In-Hand System", "Daily Status"],
        data: drivers.map((d) => [
          d.name,
          d.totalDelivered,
          d.totalSystemUpdated,
          d.totalInHand,
          d.totalSystemInHand,
          d.status === "ACTIVE" ? "Active (Green)" : "Inactive (Red)"
        ]),
        orientation: "landscape",
      });
    } else {
      exportToPdf({
        filename: `Vehicle_History_${todayStr}.pdf`,
        title: "Vehicle History & Document Expiry Tracking",
        subtitle: "PUC, Fitness & Explosives Licence Expiry Monitoring",
        dateRange: `As of ${todayStr}`,
        headers: ["Driver Name", "Vehicle Number", "PUC Expiry", "Fitness Expiry", "Explosives Expiry", "Status"],
        data: vehicleHistory.map((v) => [
          v.driverName,
          v.vehicleNumber,
          v.pollutionExpiry,
          v.fitnessExpiry,
          v.explosivesExpiry,
          v.documentStatus
        ]),
        orientation: "landscape",
      });
    }
  };

  return (
    <Box p={3}>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3} flexWrap="wrap" gap={2}>
        <Box>
          <Typography variant="h5" fontWeight="700" color="#0f172a">
            Driver Management Screen
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Monitor item-wise cylinder allocation, deliveries, in-hands, SDMS updates, and vehicle document validity
          </Typography>
        </Box>

        <Stack direction="row" spacing={1.5}>
          <Button
            variant="outlined"
            size="small"
            startIcon={<FileDownloadOutlinedIcon />}
            onClick={handleExportExcel}
            sx={{ textTransform: "none", borderColor: "#0284c7", color: "#0284c7", fontWeight: 600 }}
          >
            Export Excel
          </Button>
          <Button
            variant="contained"
            size="small"
            startIcon={<PictureAsPdfOutlinedIcon />}
            onClick={handleExportPdf}
            sx={{ textTransform: "none", bgcolor: "#0f172a", fontWeight: 600 }}
          >
            Export PDF
          </Button>
        </Stack>
      </Box>

      {/* SUMMARY STAT CARDS */}
      <Box display="grid" gridTemplateColumns={{ xs: "1fr", sm: "repeat(2, 1fr)", md: "repeat(4, 1fr)" }} gap={2.5} mb={3}>
        <Card sx={{ borderRadius: 3, border: "1px solid #e2e8f0", boxShadow: "none" }}>
          <CardContent sx={{ p: 2.5 }}>
            <Typography variant="caption" color="text.secondary" fontWeight={600}>
              TOTAL DRIVERS
            </Typography>
            <Typography variant="h5" fontWeight="700" color="#1e293b" mt={0.5}>
              {summary.totalDrivers}
            </Typography>
            <Typography variant="body2" color="text.secondary" mt={0.5}>
              Registered delivery agents
            </Typography>
          </CardContent>
        </Card>

        <Card sx={{ borderRadius: 3, border: "1px solid #e2e8f0", boxShadow: "none" }}>
          <CardContent sx={{ p: 2.5 }}>
            <Typography variant="caption" color="#16a34a" fontWeight={700}>
              ACTIVE TODAY (ALLOCATED)
            </Typography>
            <Typography variant="h5" fontWeight="700" color="#15803d" mt={0.5}>
              {summary.activeToday}
            </Typography>
            <Typography variant="body2" color="text.secondary" mt={0.5}>
              Allocated cylinders by Godown Manager
            </Typography>
          </CardContent>
        </Card>

        <Card sx={{ borderRadius: 3, border: "1px solid #e2e8f0", boxShadow: "none" }}>
          <CardContent sx={{ p: 2.5 }}>
            <Typography variant="caption" color="text.secondary" fontWeight={600}>
              DELIVERED TODAY
            </Typography>
            <Typography variant="h5" fontWeight="700" color="#2563eb" mt={0.5}>
              {summary.deliveredToday}
            </Typography>
            <Typography variant="body2" color="text.secondary" mt={0.5}>
              Total delivered cylinders
            </Typography>
          </CardContent>
        </Card>

        <Card sx={{ borderRadius: 3, border: "1px solid #e2e8f0", boxShadow: "none" }}>
          <CardContent sx={{ p: 2.5 }}>
            <Typography variant="caption" color="text.secondary" fontWeight={600}>
              IN HAND WITH DRIVERS
            </Typography>
            <Typography variant="h5" fontWeight="700" color="#f97316" mt={0.5}>
              {summary.inHandToday}
            </Typography>
            <Typography variant="body2" color="text.secondary" mt={0.5}>
              Remaining with drivers for delivery
            </Typography>
          </CardContent>
        </Card>
      </Box>

      {/* DATE FILTER */}
      <Paper sx={{ p: 2.5, mb: 3, borderRadius: 3, border: "1px solid #e2e8f0", boxShadow: "none" }}>
        <Box display="flex" flexWrap="wrap" gap={2} alignItems="center">
          <TextField
            size="small"
            type="date"
            label="From Date"
            InputLabelProps={{ shrink: true }}
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
          <TextField
            size="small"
            type="date"
            label="To Date"
            InputLabelProps={{ shrink: true }}
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
          <Button
            variant="outlined"
            size="small"
            onClick={() => {
              setStartDate(todayStr);
              setEndDate(todayStr);
            }}
            sx={{ textTransform: "none", fontWeight: 600 }}
          >
            Reset to Today
          </Button>
        </Box>
      </Paper>

      {/* TABS */}
      <Paper sx={{ borderRadius: 3, border: "1px solid #e2e8f0", overflow: "hidden", boxShadow: "none" }}>
        <Box borderBottom="1px solid #e2e8f0" px={2} bgcolor="#f8fafc">
          <Tabs
            value={activeTab}
            onChange={(_, val) => setActiveTab(val)}
            sx={{
              "& .MuiTab-root": { textTransform: "none", fontWeight: 600, fontSize: "14px", py: 2 },
            }}
          >
            <Tab value="overview" label="1. Driver Operations & Item-wise Breakdown" />
            <Tab
              value="vehicleHistory"
              icon={<DirectionsCarOutlinedIcon sx={{ fontSize: 18 }} />}
              iconPosition="start"
              label={`2. Vehicle History & Expiry Tracking [${vehicleHistory.length}]`}
            />
          </Tabs>
        </Box>

        {loading ? (
          <Box p={6} display="flex" justifyContent="center">
            <CircularProgress />
          </Box>
        ) : (
          <Box p={2}>
            {/* TAB 1: DRIVER MANAGEMENT TABLE REDESIGN */}
            {activeTab === "overview" && (
              <>
                {/* Header bar with summary & Expand All / Collapse All */}
                <Box display="flex" justifyContent="space-between" alignItems="center" mb={1.5} px={0.5}>
                  <Typography variant="body2" color="text.secondary">
                    Total <strong>{drivers.length}</strong> drivers • <strong style={{ color: "#1d4ed8" }}>{driversWithDeliveriesCount}</strong> with deliveries
                  </Typography>
                  {driversWithDetails.length > 0 && (
                    <Button
                      size="small"
                      variant="outlined"
                      onClick={handleToggleAll}
                      startIcon={isAllExpanded ? <KeyboardArrowUpIcon /> : <KeyboardArrowDownIcon />}
                      sx={{
                        textTransform: "none",
                        fontWeight: 600,
                        fontSize: "12px",
                        py: 0.4,
                        px: 1.5,
                        borderColor: "#cbd5e1",
                        color: "#334155",
                        "&:hover": { borderColor: "#94a3b8", bgcolor: "#f8fafc" },
                      }}
                    >
                      {isAllExpanded ? "Collapse All Rows" : "Expand All Rows"}
                    </Button>
                  )}
                </Box>

                <Table sx={{ minWidth: 700, "& td, & th": { py: 1.5, px: 2 } }}>
                  <TableHead sx={{ bgcolor: "#f1f5f9" }}>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700, color: "#475569", width: "22%" }}>Name</TableCell>
                      <TableCell sx={{ fontWeight: 700, color: "#475569", width: "35%" }}>
                        Deliveries
                        <Typography variant="caption" display="block" color="text.secondary">
                          Item-wise Delivered Qty & System Updated Qty
                        </Typography>
                      </TableCell>
                      <TableCell sx={{ fontWeight: 700, color: "#475569", width: "30%" }}>
                        In Hands
                        <Typography variant="caption" display="block" color="text.secondary">
                          Item-wise In-Hand Qty & System Updated Qty
                        </Typography>
                      </TableCell>
                      <TableCell sx={{ fontWeight: 700, color: "#475569", width: "13%", textAlign: "center" }}>
                        Status
                        <Typography variant="caption" display="block" color="text.secondary">
                          Daily Allocation
                        </Typography>
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {drivers.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={4} align="center" sx={{ py: 4, color: "#64748b" }}>
                          No driver records found.
                        </TableCell>
                      </TableRow>
                    ) : (
                      drivers.map((d) => {
                        const isActive = d.status === "ACTIVE";
                        const hasDeliveries = Boolean(d.deliveries && d.deliveries.length > 0);
                        const hasInHands = Boolean(d.inHands && d.inHands.length > 0);
                        const hasDetails = hasDeliveries || hasInHands;
                        const isExpanded = Boolean(expandedRows[d.id]);

                        return (
                          <TableRow
                            key={d.id}
                            hover
                            sx={{
                              verticalAlign: "top",
                              bgcolor: isExpanded ? "#f8fafc" : "inherit",
                              transition: "background-color 0.2s",
                            }}
                          >
                            {/* Name */}
                            <TableCell sx={{ verticalAlign: isExpanded ? "top" : "middle" }}>
                              <Box display="flex" alignItems="center" gap={1}>
                                {hasDetails ? (
                                  <IconButton
                                    size="small"
                                    onClick={() => toggleRow(d.id)}
                                    sx={{
                                      p: 0.5,
                                      color: isExpanded ? "#2563eb" : "#64748b",
                                      bgcolor: isExpanded ? "#eff6ff" : "transparent",
                                      "&:hover": { bgcolor: isExpanded ? "#dbeafe" : "#f1f5f9" },
                                    }}
                                    title={isExpanded ? "Collapse item breakdown" : "Expand item breakdown"}
                                    aria-label={isExpanded ? "Collapse item breakdown" : "Expand item breakdown"}
                                  >
                                    {isExpanded ? <KeyboardArrowUpIcon fontSize="small" /> : <KeyboardArrowDownIcon fontSize="small" />}
                                  </IconButton>
                                ) : (
                                  <Box sx={{ width: 28 }} />
                                )}
                                <Box>
                                  <Typography fontWeight={700} color="#0f172a" fontSize="14px">
                                    {d.name}
                                  </Typography>
                                  <Typography variant="caption" color="text.secondary">
                                    ID: #{d.id} • {d.phone || "No phone"}
                                  </Typography>
                                </Box>
                              </Box>
                            </TableCell>

                            {/* Deliveries: Item-wise */}
                            <TableCell sx={{ verticalAlign: isExpanded ? "top" : "middle" }}>
                              {hasDeliveries ? (
                                <Box>
                                  <Box display="flex" alignItems="center" flexWrap="wrap" gap={1} mb={isExpanded ? 1.5 : 0}>
                                    <Chip
                                      label={`${d.totalDelivered ?? 0} Delivered`}
                                      size="small"
                                      onClick={() => toggleRow(d.id)}
                                      sx={{
                                        fontWeight: 700,
                                        fontSize: "12px",
                                        cursor: "pointer",
                                        bgcolor: "#dbeafe",
                                        color: "#1d4ed8",
                                        border: "1px solid #93c5fd",
                                        "&:hover": { bgcolor: "#bfdbfe" },
                                      }}
                                    />
                                    <Button
                                      size="small"
                                      onClick={() => toggleRow(d.id)}
                                      endIcon={isExpanded ? <KeyboardArrowUpIcon sx={{ fontSize: 16 }} /> : <KeyboardArrowDownIcon sx={{ fontSize: 16 }} />}
                                      sx={{
                                        textTransform: "none",
                                        fontSize: "12px",
                                        fontWeight: 600,
                                        py: 0.2,
                                        px: 1,
                                        minWidth: "auto",
                                        color: isExpanded ? "#2563eb" : "#475569",
                                      }}
                                    >
                                      {isExpanded ? "Hide breakdown" : `View breakdown (${d.deliveries.length} items)`}
                                    </Button>
                                  </Box>

                                  <Collapse in={isExpanded} timeout="auto" unmountOnExit>
                                    <Box sx={{ bgcolor: "#ffffff", p: 1, borderRadius: "6px", border: "1px solid #e2e8f0" }}>
                                      <table style={{ width: "100%", fontSize: "12px", borderCollapse: "collapse" }}>
                                        <thead>
                                          <tr style={{ color: "#64748b", borderBottom: "1px solid #e2e8f0" }}>
                                            <th style={{ textAlign: "left", paddingBottom: "4px" }}>Item Name</th>
                                            <th style={{ textAlign: "right", paddingBottom: "4px" }}>Delivered</th>
                                            <th style={{ textAlign: "right", paddingBottom: "4px" }}>System Updated</th>
                                          </tr>
                                        </thead>
                                        <tbody>
                                          {d.deliveries.map((item: any, idx: number) => (
                                            <tr key={idx} style={{ borderBottom: "1px dashed #f1f5f9" }}>
                                              <td style={{ padding: "4px 0", fontWeight: 500 }}>{item.itemName}</td>
                                              <td style={{ textAlign: "right", padding: "4px 0", fontWeight: 600 }}>{item.deliveredQty}</td>
                                              <td style={{ textAlign: "right", padding: "4px 0", color: "#16a34a", fontWeight: 600 }}>
                                                {item.systemUpdatedQty}
                                              </td>
                                            </tr>
                                          ))}
                                          <tr style={{ borderTop: "1px solid #cbd5e1", fontWeight: 700 }}>
                                            <td style={{ paddingTop: "4px" }}>Total</td>
                                            <td style={{ textAlign: "right", paddingTop: "4px" }}>{d.totalDelivered}</td>
                                            <td style={{ textAlign: "right", paddingTop: "4px", color: "#16a34a" }}>{d.totalSystemUpdated}</td>
                                          </tr>
                                        </tbody>
                                      </table>
                                    </Box>
                                  </Collapse>
                                </Box>
                              ) : (
                                <Box display="flex" alignItems="center" gap={1}>
                                  <Chip
                                    label="0 Delivered"
                                    size="small"
                                    sx={{
                                      fontWeight: 600,
                                      fontSize: "12px",
                                      bgcolor: "#f1f5f9",
                                      color: "#64748b",
                                      border: "1px solid #e2e8f0",
                                    }}
                                  />
                                  <Typography variant="body2" color="text.secondary" fontStyle="italic" fontSize="13px">
                                    No deliveries yet for this period
                                  </Typography>
                                </Box>
                              )}
                            </TableCell>

                            {/* In Hands: Item-wise */}
                            <TableCell sx={{ verticalAlign: isExpanded ? "top" : "middle" }}>
                              {hasInHands ? (
                                <Box>
                                  <Box display="flex" alignItems="center" flexWrap="wrap" gap={1} mb={isExpanded ? 1.5 : 0}>
                                    <Chip
                                      label={`${d.totalInHand ?? 0} In Hand`}
                                      size="small"
                                      onClick={() => toggleRow(d.id)}
                                      sx={{
                                        fontWeight: 700,
                                        fontSize: "12px",
                                        cursor: "pointer",
                                        bgcolor: "#ffedd5",
                                        color: "#c2410c",
                                        border: "1px solid #fdba74",
                                        "&:hover": { bgcolor: "#fed7aa" },
                                      }}
                                    />
                                    <Button
                                      size="small"
                                      onClick={() => toggleRow(d.id)}
                                      endIcon={isExpanded ? <KeyboardArrowUpIcon sx={{ fontSize: 16 }} /> : <KeyboardArrowDownIcon sx={{ fontSize: 16 }} />}
                                      sx={{
                                        textTransform: "none",
                                        fontSize: "12px",
                                        fontWeight: 600,
                                        py: 0.2,
                                        px: 1,
                                        minWidth: "auto",
                                        color: isExpanded ? "#c2410c" : "#475569",
                                      }}
                                    >
                                      {isExpanded ? "Hide items" : `View items (${d.inHands.length})`}
                                    </Button>
                                  </Box>

                                  <Collapse in={isExpanded} timeout="auto" unmountOnExit>
                                    <Box sx={{ bgcolor: "#ffffff", p: 1, borderRadius: "6px", border: "1px solid #e2e8f0" }}>
                                      <table style={{ width: "100%", fontSize: "12px", borderCollapse: "collapse" }}>
                                        <thead>
                                          <tr style={{ color: "#64748b", borderBottom: "1px solid #e2e8f0" }}>
                                            <th style={{ textAlign: "left", paddingBottom: "4px" }}>Item Name</th>
                                            <th style={{ textAlign: "right", paddingBottom: "4px" }}>In Hand</th>
                                            <th style={{ textAlign: "right", paddingBottom: "4px" }}>System In Hand</th>
                                          </tr>
                                        </thead>
                                        <tbody>
                                          {d.inHands.map((item: any, idx: number) => (
                                            <tr key={idx} style={{ borderBottom: "1px dashed #f1f5f9" }}>
                                              <td style={{ padding: "4px 0", fontWeight: 500 }}>{item.itemName}</td>
                                              <td style={{ textAlign: "right", padding: "4px 0", fontWeight: 600, color: "#f97316" }}>
                                                {item.inHandQty}
                                              </td>
                                              <td style={{ textAlign: "right", padding: "4px 0", fontWeight: 600 }}>
                                                {item.systemUpdatedQty}
                                              </td>
                                            </tr>
                                          ))}
                                          <tr style={{ borderTop: "1px solid #cbd5e1", fontWeight: 700 }}>
                                            <td style={{ paddingTop: "4px" }}>Total</td>
                                            <td style={{ textAlign: "right", paddingTop: "4px", color: "#f97316" }}>{d.totalInHand}</td>
                                            <td style={{ textAlign: "right", paddingTop: "4px" }}>{d.totalSystemInHand}</td>
                                          </tr>
                                        </tbody>
                                      </table>
                                    </Box>
                                  </Collapse>
                                </Box>
                              ) : (
                                <Box display="flex" alignItems="center" gap={1}>
                                  <Chip
                                    label="0 In Hand"
                                    size="small"
                                    sx={{
                                      fontWeight: 600,
                                      fontSize: "12px",
                                      bgcolor: "#f1f5f9",
                                      color: "#64748b",
                                      border: "1px solid #e2e8f0",
                                    }}
                                  />
                                  <Typography variant="body2" color="text.secondary" fontStyle="italic" fontSize="13px">
                                    0 cylinders in hand
                                  </Typography>
                                </Box>
                              )}
                            </TableCell>

                            {/* Status: Active / Inactive based on daily allocation */}
                            <TableCell align="center" sx={{ verticalAlign: isExpanded ? "top" : "middle" }}>
                              <Chip
                                label={isActive ? "Active" : "Inactive"}
                                size="medium"
                                sx={{
                                  fontWeight: 700,
                                  px: 1.5,
                                  bgcolor: isActive ? "#dcfce7" : "#fee2e2",
                                  color: isActive ? "#15803d" : "#b91c1c",
                                  border: `1px solid ${isActive ? "#86efac" : "#fca5a5"}`,
                                }}
                              />
                              <Typography variant="caption" display="block" color="text.secondary" mt={0.5}>
                                {isActive ? "Allocated Today" : "No Allocation"}
                              </Typography>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </>
            )}

            {/* TAB 2: SEPARATE TAB – VEHICLE HISTORY & DOCUMENT EXPIRY TRACKING */}
            {activeTab === "vehicleHistory" && (
              <>
                {/* Header bar with summary & + Add Vehicle Button */}
                <Box
                  display="flex"
                  justifyContent="space-between"
                  alignItems="center"
                  mb={2}
                  px={0.5}
                  flexWrap="wrap"
                  gap={1.5}
                >
                  <Box>
                    <Typography variant="subtitle1" fontWeight="700" color="#0f172a">
                      Registered Agency Vehicles ({vehicleHistory.length})
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Manage vehicle records, driver assignments, and statutory compliance documents
                    </Typography>
                  </Box>
                  <Button
                    variant="contained"
                    size="small"
                    startIcon={<AddIcon />}
                    onClick={handleOpenAddVehicle}
                    sx={{
                      textTransform: "none",
                      bgcolor: "#0f172a",
                      color: "#ffffff",
                      fontWeight: 600,
                      px: 2,
                      py: 0.8,
                      borderRadius: 2,
                      "&:hover": { bgcolor: "#1e293b" },
                    }}
                  >
                    + Add Vehicle
                  </Button>
                </Box>

                <Table sx={{ minWidth: 700, "& td, & th": { py: 1.5, px: 2 } }}>
                  <TableHead sx={{ bgcolor: "#f1f5f9" }}>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700, color: "#475569" }}>Delivery Agent Name</TableCell>
                      <TableCell sx={{ fontWeight: 700, color: "#475569" }}>Vehicle Number</TableCell>
                      <TableCell sx={{ fontWeight: 700, color: "#475569" }}>Pollution Certificate Expiry (PUC)</TableCell>
                      <TableCell sx={{ fontWeight: 700, color: "#475569" }}>Fitness / Test Expiry</TableCell>
                      <TableCell sx={{ fontWeight: 700, color: "#475569" }}>Explosives Licence Expiry</TableCell>
                      <TableCell sx={{ fontWeight: 700, color: "#475569", textAlign: "center" }}>Document Status</TableCell>
                      <TableCell sx={{ fontWeight: 700, color: "#475569", textAlign: "center" }}>Action</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {vehicleHistory.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={7} align="center" sx={{ py: 5, color: "#64748b" }}>
                          <Typography variant="body2" fontWeight="600" color="text.secondary" mb={1}>
                            No vehicle records found.
                          </Typography>
                          <Button
                            size="small"
                            variant="outlined"
                            startIcon={<AddIcon />}
                            onClick={handleOpenAddVehicle}
                            sx={{ textTransform: "none", fontWeight: 600 }}
                          >
                            Add First Vehicle
                          </Button>
                        </TableCell>
                      </TableRow>
                    ) : (
                      vehicleHistory.map((veh, idx) => (
                        <TableRow key={veh.vehicleId ? `veh-${veh.vehicleId}` : `drv-${veh.driverId || idx}`} hover>
                          <TableCell sx={{ fontWeight: 600, color: "#0f172a" }}>
                            {veh.driverName && veh.driverName !== "Unassigned" ? (
                              veh.driverName
                            ) : (
                              <Chip
                                label="Unassigned"
                                size="small"
                                sx={{ bgcolor: "#f1f5f9", color: "#64748b", fontWeight: 600 }}
                              />
                            )}
                          </TableCell>
                          <TableCell sx={{ fontWeight: 600 }}>{veh.vehicleNumber || "—"}</TableCell>
                          <TableCell>{veh.pollutionExpiry || "—"}</TableCell>
                          <TableCell>{veh.fitnessExpiry || "—"}</TableCell>
                          <TableCell>{veh.explosivesExpiry || "—"}</TableCell>
                          <TableCell align="center">{getDocStatusChip(veh.documentStatus)}</TableCell>
                          <TableCell align="center">
                            <Button
                              size="small"
                              variant="outlined"
                              startIcon={<EditOutlinedIcon fontSize="small" />}
                              onClick={() => handleOpenEditVehicle(veh)}
                              sx={{ textTransform: "none", fontWeight: 600 }}
                            >
                              View / Update
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </>
            )}
          </Box>
        )}
      </Paper>

      {/* MODAL: ADD NEW VEHICLE */}
      <Dialog
        open={addModalOpen}
        onClose={() => !addingVehicle && setAddModalOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 700, pb: 1, display: "flex", alignItems: "center", gap: 1 }}>
          <DirectionsCarOutlinedIcon sx={{ color: "#0284c7" }} />
          Add New Vehicle
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2.5} mt={1}>
            {addError && (
              <Alert severity="error" sx={{ mb: 1 }}>
                {addError}
              </Alert>
            )}

            <TextField
              label="Vehicle Registration Number *"
              placeholder="e.g. KL08BH3456"
              fullWidth
              size="small"
              required
              value={addForm.vehicleNumber}
              onChange={(e) => {
                setAddForm({ ...addForm, vehicleNumber: e.target.value.toUpperCase() });
                if (addError) setAddError("");
              }}
              helperText="Enter the official registration plate number (uppercase)"
            />

            <FormControl fullWidth size="small">
              <InputLabel id="assign-driver-label">Assign Delivery Agent / Driver</InputLabel>
              <Select
                labelId="assign-driver-label"
                label="Assign Delivery Agent / Driver"
                value={addForm.driverId}
                onChange={(e) => setAddForm({ ...addForm, driverId: e.target.value })}
              >
                <MenuItem value="">
                  <em>None (Unassigned Agency Vehicle)</em>
                </MenuItem>
                {drivers.map((d) => (
                  <MenuItem key={d.id} value={String(d.id)}>
                    {d.name} {d.phone ? `(${d.phone})` : ""}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl fullWidth size="small">
              <InputLabel id="vehicle-type-label">Vehicle Type</InputLabel>
              <Select
                labelId="vehicle-type-label"
                label="Vehicle Type"
                value={addForm.vehicleType}
                onChange={(e) => setAddForm({ ...addForm, vehicleType: e.target.value })}
              >
                <MenuItem value="TRUCK">Truck / Commercial Carrier</MenuItem>
                <MenuItem value="PICKUP">Pickup / Small Commercial</MenuItem>
                <MenuItem value="AUTO">Auto / 3-Wheeler</MenuItem>
                <MenuItem value="TWO_WHEELER">Two Wheeler / Bike</MenuItem>
                <MenuItem value="OTHER">Other</MenuItem>
              </Select>
            </FormControl>

            <Typography variant="subtitle2" fontWeight={700} color="#334155" pt={1}>
              Statutory Documents & Expiry Dates
            </Typography>

            <TextField
              label="Pollution Certificate Expiry (PUC)"
              type="date"
              fullWidth
              size="small"
              InputLabelProps={{ shrink: true }}
              value={addForm.pollutionExpiry}
              onChange={(e) => setAddForm({ ...addForm, pollutionExpiry: e.target.value })}
            />

            <TextField
              label="Fitness / Test Certificate Expiry"
              type="date"
              fullWidth
              size="small"
              InputLabelProps={{ shrink: true }}
              value={addForm.fitnessExpiry}
              onChange={(e) => setAddForm({ ...addForm, fitnessExpiry: e.target.value })}
            />

            <TextField
              label="Explosives Licence Expiry Date"
              type="date"
              fullWidth
              size="small"
              InputLabelProps={{ shrink: true }}
              value={addForm.explosivesExpiry}
              onChange={(e) => setAddForm({ ...addForm, explosivesExpiry: e.target.value })}
            />

            <TextField
              label="Insurance Expiry Date"
              type="date"
              fullWidth
              size="small"
              InputLabelProps={{ shrink: true }}
              value={addForm.insuranceExpiry}
              onChange={(e) => setAddForm({ ...addForm, insuranceExpiry: e.target.value })}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2, justifyContent: "space-between" }}>
          <Button
            onClick={() => setAddModalOpen(false)}
            disabled={addingVehicle}
            sx={{ textTransform: "none", color: "#64748b" }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleSaveNewVehicle}
            disabled={addingVehicle}
            sx={{
              textTransform: "none",
              bgcolor: "#0f172a",
              color: "#ffffff",
              fontWeight: 600,
              px: 3,
              "&:hover": { bgcolor: "#1e293b" },
            }}
          >
            {addingVehicle ? <CircularProgress size={20} color="inherit" /> : "Add Vehicle"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* MODAL: VIEW / UPDATE VEHICLE DOCUMENTS */}
      <Dialog
        open={editModalOpen}
        onClose={() => !savingVehicle && setEditModalOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle sx={{ fontWeight: 700, pb: 1 }}>
          Update Vehicle Documents – {selectedVehicle?.vehicleNumber || selectedVehicle?.driverName}
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2.5} mt={1}>
            {editError && (
              <Alert severity="error" sx={{ mb: 1 }}>
                {editError}
              </Alert>
            )}

            <TextField
              label="Vehicle Registration Number *"
              fullWidth
              size="small"
              required
              value={editForm.vehicleNumber}
              onChange={(e) => {
                setEditForm({ ...editForm, vehicleNumber: e.target.value.toUpperCase() });
                if (editError) setEditError("");
              }}
            />

            <FormControl fullWidth size="small">
              <InputLabel id="edit-assign-driver-label">Assign Delivery Agent / Driver</InputLabel>
              <Select
                labelId="edit-assign-driver-label"
                label="Assign Delivery Agent / Driver"
                value={editForm.driverId}
                onChange={(e) => setEditForm({ ...editForm, driverId: e.target.value })}
              >
                <MenuItem value="">
                  <em>None (Unassigned Agency Vehicle)</em>
                </MenuItem>
                {drivers.map((d) => (
                  <MenuItem key={d.id} value={String(d.id)}>
                    {d.name} {d.phone ? `(${d.phone})` : ""}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <FormControl fullWidth size="small">
              <InputLabel id="edit-vehicle-type-label">Vehicle Type</InputLabel>
              <Select
                labelId="edit-vehicle-type-label"
                label="Vehicle Type"
                value={editForm.vehicleType}
                onChange={(e) => setEditForm({ ...editForm, vehicleType: e.target.value })}
              >
                <MenuItem value="TRUCK">Truck / Commercial Carrier</MenuItem>
                <MenuItem value="PICKUP">Pickup / Small Commercial</MenuItem>
                <MenuItem value="AUTO">Auto / 3-Wheeler</MenuItem>
                <MenuItem value="TWO_WHEELER">Two Wheeler / Bike</MenuItem>
                <MenuItem value="OTHER">Other</MenuItem>
              </Select>
            </FormControl>

            <Typography variant="subtitle2" fontWeight={700} color="#334155" pt={1}>
              Statutory Documents & Expiry Dates
            </Typography>

            <TextField
              label="Pollution Certificate Expiry (PUC)"
              type="date"
              fullWidth
              size="small"
              InputLabelProps={{ shrink: true }}
              value={editForm.pollutionExpiry}
              onChange={(e) => setEditForm({ ...editForm, pollutionExpiry: e.target.value })}
            />

            <TextField
              label="Fitness / Test Certificate Expiry"
              type="date"
              fullWidth
              size="small"
              InputLabelProps={{ shrink: true }}
              value={editForm.fitnessExpiry}
              onChange={(e) => setEditForm({ ...editForm, fitnessExpiry: e.target.value })}
            />

            <TextField
              label="Explosives Licence Expiry Date"
              type="date"
              fullWidth
              size="small"
              InputLabelProps={{ shrink: true }}
              value={editForm.explosivesExpiry}
              onChange={(e) => setEditForm({ ...editForm, explosivesExpiry: e.target.value })}
            />

            <TextField
              label="Insurance Expiry Date"
              type="date"
              fullWidth
              size="small"
              InputLabelProps={{ shrink: true }}
              value={editForm.insuranceExpiry}
              onChange={(e) => setEditForm({ ...editForm, insuranceExpiry: e.target.value })}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2, justifyContent: "space-between" }}>
          <Button
            onClick={() => setEditModalOpen(false)}
            disabled={savingVehicle}
            sx={{ textTransform: "none", color: "#64748b" }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleSaveVehicle}
            disabled={savingVehicle}
            sx={{
              textTransform: "none",
              bgcolor: "#0f172a",
              color: "#ffffff",
              fontWeight: 600,
              px: 3,
              "&:hover": { bgcolor: "#1e293b" },
            }}
          >
            {savingVehicle ? <CircularProgress size={20} color="inherit" /> : "Save Changes"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
