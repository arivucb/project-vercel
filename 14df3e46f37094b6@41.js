function _1(md){return(
md`# Final Project Midterm Presentation - spring 2026 Ariv`
)}

function _data(FileAttachment){return(
FileAttachment("food_access_complete_prototype.csv").csv({ typed: true })
)}

function _selectedState(Inputs,data){return(
Inputs.select(
  Array.from(new Set(data.map((d) => d.State))).sort(),
  { label: "State:" }
)
)}

function _selectedYear(Inputs){return(
Inputs.range([0, 3], {
  step: 1,
  value: 3,
  label: "Year (Index):"
})
)}

function _years(){return(
[2006, 2010, 2015, 2019]
)}

function _currentYear(years,selectedYear){return(
years[selectedYear]
)}

function _dashboard(d3,data,selectedState,currentYear,invalidation)
{
  const margin = { top: 20, right: 30, bottom: 60, left: 70 };
  const width = 1000;
  const hS = 350;
  const hB = 250;

  const groups = ["Kids", "Seniors", "White", "Black", "Asian", "Hispanic"];
  const demoCols = [
    "lakidshalfshare",
    "laseniorshalfshare",
    "lawhitehalfshare",
    "lablackhalfshare",
    "laasianhalfshare",
    "lahisphalfshare"
  ];

  const container = d3.create("div").attr("class", "dashboard-container");

  container.append("style").text(`
    .dashboard-container { font-family: 'Inter', system-ui, sans-serif; background: white; padding: 30px; border-radius: 16px; }
    .dot { stroke: #fff; stroke-width: 0.5px; opacity: 0.6; cursor: pointer; transition: opacity 0.2s; }
    .dot.active { opacity: 1; stroke: #000; stroke-width: 2px; }
    .bar { fill: #60a5fa; transition: fill 0.2s; }
    .bar.highlight { fill: #2563eb; }
    .axis-label { font-size: 12px; font-weight: 600; fill: #6b7280; text-transform: uppercase; }
    .tooltip { 
      position: fixed; background: rgba(17, 24, 39, 0.95); color: white; 
      padding: 12px; border-radius: 8px; pointer-events: none; 
      font-size: 12px; line-height: 1.5; z-index: 10000; 
    }
  `);

  const tooltip = d3
    .select("body")
    .append("div")
    .attr("class", "tooltip")
    .style("opacity", 0);

  const svgS = container.append("svg").attr("viewBox", [0, 0, width, hS]);
  const svgB = container.append("svg").attr("viewBox", [0, 0, width, hB]);

  const gS = svgS
    .append("g")
    .attr("transform", `translate(${margin.left},${margin.top})`);
  const gB = svgB
    .append("g")
    .attr("transform", `translate(${margin.left},${margin.top})`);

  const filtered = data.filter(
    (d) => d.State === selectedState && d.Year === currentYear
  );
  const stateData = data.filter((d) => d.State === selectedState);

  const xS = d3
    .scaleLinear()
    .domain([0, d3.max(stateData, (d) => d.MedianFamilyIncome)])
    .range([0, width - margin.left - margin.right]);

  const yS = d3
    .scaleLinear()
    .domain([0, 100])
    .range([hS - margin.top - margin.bottom, 0]);
  const rS = d3.scaleSqrt().domain([0, 100]).range([2, 16]);
  const colS = d3.scaleSequential(d3.interpolateYlOrRd).domain([0, 20]);

  const xB = d3
    .scaleBand()
    .domain(groups)
    .range([0, width - margin.left - margin.right])
    .padding(0.4);
  const yB = d3
    .scaleLinear()
    .domain([0, 100])
    .range([hB - margin.top - margin.bottom, 0]);

  gS.append("g")
    .attr("transform", `translate(0,${hS - margin.top - margin.bottom})`)
    .call(d3.axisBottom(xS).tickFormat(d3.format("$,.0f")));

  gS.append("g").call(d3.axisLeft(yS).tickFormat((d) => d + "%"));

  gB.append("g")
    .attr("transform", `translate(0,${hB - margin.top - margin.bottom})`)
    .call(d3.axisBottom(xB));

  gB.append("g").call(
    d3
      .axisLeft(yB)
      .ticks(5)
      .tickFormat((d) => d + "%")
  );

  const updateBars = (fData, isHighlight = false) => {
    const values = isHighlight
      ? demoCols.map((col) => +fData[col])
      : demoCols.map((col) => d3.mean(fData, (d) => +d[col]));

    gB.selectAll(".bar")
      .data(values)
      .join("rect")
      .attr("class", "bar")
      .classed("highlight", isHighlight)
      .transition()
      .duration(isHighlight ? 200 : 800)
      .attr("x", (d, i) => xB(groups[i]))
      .attr("y", (d) => yB(d))
      .attr("width", xB.bandwidth())
      .attr("height", (d) => hB - margin.top - margin.bottom - yB(d));
  };

  gS.selectAll(".dot")
    .data(filtered, (d) => d.CensusTract)
    .join("circle")
    .attr("class", "dot")
    .attr("cx", (d) => xS(d.MedianFamilyIncome))
    .attr("cy", (d) => yS(d.lapophalfshare))
    .attr("r", (d) => rS(d.PovertyRate))
    .attr("fill", (d) => colS(d.lahunvhalfshare))
    .on("mouseover", function (event, d) {
      d3.select(this).classed("active", true).raise();
      tooltip.transition().duration(100).style("opacity", 1);
      tooltip
        .html(
          `
            <strong>${d.County}</strong><br>
            Tract: ${d.CensusTract}<br>
            Income: $${d.MedianFamilyIncome.toLocaleString()}<br>
            No Vehicle: ${d.lahunvhalfshare.toFixed(1)}%
        `
        )
        .style("left", event.clientX + 15 + "px")
        .style("top", event.clientY - 28 + "px");

      updateBars(d, true);
    })
    .on("mouseout", function () {
      d3.select(this).classed("active", false);
      tooltip.transition().duration(300).style("opacity", 0);
      updateBars(filtered, false);
    });

  updateBars(filtered, false);

  gS.append("text")
    .attr("class", "axis-label")
    .attr("x", (width - margin.left) / 2)
    .attr("y", hS - margin.top - 10)
    .attr("text-anchor", "middle")
    .text("Median Family Income");

  gS.append("text")
    .attr("class", "axis-label")
    .attr("transform", "rotate(-90)")
    .attr("x", -(hS - margin.top - margin.bottom) / 2)
    .attr("y", -50) // Moves it to the left of the numbers
    .attr("text-anchor", "middle")
    .text("% Population with Low Access");
  gB.append("text")
    .attr("class", "axis-label")
    .attr("x", (width - margin.left) / 2)
    .attr("y", hB - margin.top - 10)
    .attr("text-anchor", "middle")
    .text("Demographic Group Access Levels");

  invalidation.then(() => tooltip.remove());

  return container.node();
}


export default function define(runtime, observer) {
  const main = runtime.module();
  function toString() { return this.url; }
  const fileAttachments = new Map([
    ["food_access_complete_prototype.csv", {url: new URL("./files/2cfdb1af22b2caa004a23f99e19e19171f4b5b627651ea4f0c8ae8dbb26896cb70d181c19b0d898c6902a741cfef83e9e0ccc1b767fb26b6a4eb8429620dfe6f.csv", import.meta.url), mimeType: "text/csv", toString}]
  ]);
  main.builtin("FileAttachment", runtime.fileAttachments(name => fileAttachments.get(name)));
  main.variable(observer()).define(["md"], _1);
  main.variable(observer("data")).define("data", ["FileAttachment"], _data);
  main.variable(observer("viewof selectedState")).define("viewof selectedState", ["Inputs","data"], _selectedState);
  main.variable(observer("selectedState")).define("selectedState", ["Generators", "viewof selectedState"], (G, _) => G.input(_));
  main.variable(observer("viewof selectedYear")).define("viewof selectedYear", ["Inputs"], _selectedYear);
  main.variable(observer("selectedYear")).define("selectedYear", ["Generators", "viewof selectedYear"], (G, _) => G.input(_));
  main.variable(observer("years")).define("years", _years);
  main.variable(observer("currentYear")).define("currentYear", ["years","selectedYear"], _currentYear);
  main.variable(observer("dashboard")).define("dashboard", ["d3","data","selectedState","currentYear","invalidation"], _dashboard);
  return main;
}
