# Pramaan Backlog & Out-of-Scope Roadmap Ideas

The following features were intentionally excluded from Pramaan v1 to preserve strict scope guards:

### 1. Future Financial & Invoicing Capabilities
- **Automated Tax Invoice Generation**: Transitioning confirmed Delivery Challans into formal GST Tax Invoices under Rule 48 of CGST Rules 2017 upon month-end batching.
- **e-Way Bill API Integration**: Direct integration with the National Informatics Centre (NIC) e-Way Bill portal for material consignments exceeding ₹50,000 threshold.
- **UPI Deep-Linking**: Collecting on-site cash/UPI balance payments from contractors directly via WhatsApp QR.

### 2. Multi-Dialect & Acoustic Enhancements
- **Bhojpuri & Awadhi Dialectal Acoustic Models**: Specialized fine-tuning for eastern UP / Bihar colloquial speech patterns (e.g. *chhiyaliss*, *chhattees*, *gitti*, *baalu*).
- **Hardened Edge Noise Cancellation**: Active DSP background noise cancellation using WebAssembly-compiled ONNX models running directly in the browser.

### 3. Hardware & Yard Integrations
- **Digital Weighbridge Serial Integration**: Direct RS-232 / TCP streaming from yard weighbridge scales to automatically pull gross tare weights and detect overload variance.
- **Batching Plant PLC Bridges**: Direct SCADA / PLC connection to concrete batching plants to capture real-time moisture compensation and slump readings.
- **Thermal Bluetooth ESC/POS Printing**: Direct wireless printing of 3-inch thermal parchi tickets from the Gate PWA to mobile belt printers.
