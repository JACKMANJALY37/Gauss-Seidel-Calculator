document.addEventListener('DOMContentLoaded', () => {
    const matrixSizeSelect = document.getElementById('matrixSize');
    const matrixContainer = document.getElementById('matrixContainer');
    const guessContainer = document.getElementById('guessContainer');
    const calculateBtn = document.getElementById('calculateBtn');
    const preset1Btn = document.getElementById('preset1Btn');
    const clearBtn = document.getElementById('clearBtn');
    const resultsCard = document.getElementById('resultsCard');
    const statusMessage = document.getElementById('statusMessage');
    const finalSolutionDiv = document.getElementById('finalSolution');
    const tableHeaderRow = document.getElementById('tableHeaderRow');
    const tableBody = document.getElementById('tableBody');

    function buildInputs() {
        const n = parseInt(matrixSizeSelect.value);
        
        // Build Matrix A and Vector b inputs
        matrixContainer.innerHTML = '';
        for (let i = 0; i < n; i++) {
            const rowDiv = document.createElement('div');
            rowDiv.className = 'matrix-row';

            for (let j = 0; j < n; j++) {
                const input = document.createElement('input');
                input.type = 'number';
                input.step = 'any';
                input.id = `a_${i}_${j}`;
                input.value = (i === j) ? '4' : '1'; // Default diagonal dominant pattern
                rowDiv.appendChild(input);

                const label = document.createElement('span');
                label.className = 'matrix-separator';
                label.innerHTML = `<b>x<sub>${j+1}</sub></b>${j < n - 1 ? ' +' : ''}`;
                rowDiv.appendChild(label);
            }

            const equalsSpan = document.createElement('span');
            equalsSpan.className = 'matrix-separator';
            equalsSpan.innerHTML = '<b>=</b>';
            rowDiv.appendChild(equalsSpan);

            const bInput = document.createElement('input');
            bInput.type = 'number';
            bInput.step = 'any';
            bInput.id = `b_${i}`;
            bInput.value = '10';
            rowDiv.appendChild(bInput);

            matrixContainer.appendChild(rowDiv);
        }

        // Build Initial Guess [x0] inputs
        guessContainer.innerHTML = '';
        const guessGrid = document.createElement('div');
        guessGrid.className = 'guess-grid';
        
        for (let i = 0; i < n; i++) {
            const itemDiv = document.createElement('div');
            itemDiv.className = 'guess-item';
            
            const label = document.createElement('label');
            label.innerHTML = `<b>x<sub>${i+1}</sub>(0)</b>`;
            
            const input = document.createElement('input');
            input.type = 'number';
            input.step = 'any';
            input.id = `x0_${i}`;
            input.value = '0';
            
            itemDiv.appendChild(label);
            itemDiv.appendChild(input);
            guessGrid.appendChild(itemDiv);
        }
        guessContainer.appendChild(guessGrid);
    }

    matrixSizeSelect.addEventListener('change', buildInputs);

    // Preset 3x3 Diagonally Dominant System:
    // 4x + y - z = 7
    // x + 5y + z = 8
    // 2x - y + 6y = 9 (simplified: 2x - y + 6z = 9)
    preset1Btn.addEventListener('click', () => {
        matrixSizeSelect.value = '3';
        buildInputs();

        const presetValues = {
            a_0_0: '4', a_0_1: '1', a_0_2: '-1', b_0: '7',
            a_1_0: '1', a_1_1: '5', a_1_2: '1',  b_1: '8',
            a_2_0: '2', a_2_1: '-1', a_2_2: '6', b_2: '9',
            x0_0: '0', x0_1: '0', x0_2: '0'
        };

        for (const [id, val] of Object.entries(presetValues)) {
            const el = document.getElementById(id);
            if (el) el.value = val;
        }
    });

    clearBtn.addEventListener('click', () => {
        const inputs = document.querySelectorAll('input[type="number"]');
        inputs.forEach(input => input.value = '0');
    });

    calculateBtn.addEventListener('click', () => {
        const n = parseInt(matrixSizeSelect.value);
        let A = [];
        let b = [];
        let x = [];

        // Read Matrix A and Vector b
        for (let i = 0; i < n; i++) {
            let row = [];
            for (let j = 0; j < n; j++) {
                row.push(parseFloat(document.getElementById(`a_${i}_${j}`).value) || 0);
            }
            A.push(row);
            b.push(parseFloat(document.getElementById(`b_${i}`).value) || 0);
        }

        // Read Initial Guess x0
        for (let i = 0; i < n; i++) {
            x.push(parseFloat(document.getElementById(`x0_${i}`).value) || 0);
        }

        const tol = parseFloat(document.getElementById('tolerance').value) || 1e-6;
        const numIter = parseInt(document.getElementById('numIter').value) || 10;
        const maxIter = parseInt(document.getElementById('maxIter').value) || 100;
        const targetIterations = Math.min(numIter, maxIter);

        // Perform Gauss-Seidel Iterations
        let history = [];
        let converged = false;
        let iterationsUsed = 0;

        for (let k = 0; k < targetIterations; k++) {
            let x_old = [...x];

            for (let i = 0; i < n; i++) {
                let sigma = 0;
                for (let j = 0; j < n; j++) {
                    if (j !== i) {
                        sigma += A[i][j] * x[j];
                    }
                }
                
                if (A[i][i] === 0) {
                    alert(`Zero detected on diagonal at row ${i+1}. Method cannot proceed.`);
                    return;
                }

                x[i] = (b[i] - sigma) / A[i][i];
            }

            history.push([...x]);
            iterationsUsed = k + 1;

            // Check infinity norm convergence
            let maxDiff = 0;
            for (let i = 0; i < n; i++) {
                let diff = Math.abs(x[i] - x_old[i]);
                if (diff > maxDiff) maxDiff = diff;
            }

            if (maxDiff < tol) {
                converged = true;
                break;
            }
        }

        // Render Results
        resultsCard.classList.remove('hidden');
        
        if (converged) {
            statusMessage.className = 'status-badge status-success';
            statusMessage.innerHTML = `<b>SUCCESS: CONVERGED IN ${iterationsUsed} ITERATION(S)</b>`;
        } else {
            statusMessage.className = 'status-badge status-warning';
            statusMessage.innerHTML = `<b>WARNING: REACHED ${targetIterations} ITERATION(S) WITHOUT FULL CONVERGENCE</b>`;
        }

        // Render Final Solution
        let solutionText = x.map((val, idx) => `<b>x<sub>${idx+1}</sub> = ${val.toFixed(6)}</b>`).join(' &nbsp;|&nbsp; ');
        finalSolutionDiv.innerHTML = solutionText;

        // Render Iteration Table Header
        let headerHTML = '<th><b>Iteration</b></th>';
        for (let i = 0; i < n; i++) {
            headerHTML += `<th><b>x<sub>${i+1}</sub></b></th>`;
        }
        tableHeaderRow.innerHTML = headerHTML;

        // Render Iteration Table Body
        tableBody.innerHTML = '';
        history.forEach((step, index) => {
            let tr = document.createElement('tr');
            let tdIter = document.createElement('td');
            tdIter.innerHTML = `<b>${index + 1}</b>`;
            tr.appendChild(tdIter);

            step.forEach(val => {
                let tdVal = document.createElement('td');
                tdVal.innerHTML = `<b>${val.toFixed(6)}</b>`;
                tr.appendChild(tdVal);
            });

            tableBody.appendChild(tr);
        });
    });

    // Initialize default inputs on load
    buildInputs();
});