const util = require('util');
const exec = util.promisify(require('child_process').exec);
const readline = require('readline');
const fs = require('fs');

// Function to prompt the user
function askQuestion(query) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => rl.question(query, (ans) => {
    rl.close();
    resolve(ans);
  }));
}

(async () => {
  const scale = await askQuestion('Scale percentage (e.g. 80): ');
  const start = await askQuestion('Start time in seconds (e.g. 1.25): ');
  const end = await askQuestion('End time in seconds (0 for full length): ');

  let ffmpegCmd1, ffmpegCmd2;

  if (end === '0') {
    // Generate palette for full video from start time (take 10 seconds for palette)
    ffmpegCmd1 = `ffmpeg -ss ${start} -i input.mp4 -t 10 -vf "fps=15,scale=iw*${scale}/100:ih*${scale}/100:flags=lanczos,palettegen" -y palette.png`;
    
    // Create GIF from start time to end
    ffmpegCmd2 = `ffmpeg -ss ${start} -i input.mp4 -i palette.png -filter_complex "[0:v]fps=15,scale=iw*${scale}/100:ih*${scale}/100:flags=lanczos[v];[v][1:v]paletteuse" output.gif`;
  } else {
    const duration = parseFloat(end) - parseFloat(start);
    
    // Generate palette for specified duration
    ffmpegCmd1 = `ffmpeg -ss ${start} -i input.mp4 -t ${duration} -vf "fps=15,scale=iw*${scale}/100:ih*${scale}/100:flags=lanczos,palettegen" -y palette.png`;
    
    // Create GIF with specified duration
    ffmpegCmd2 = `ffmpeg -ss ${start} -i input.mp4 -i palette.png -t ${duration} -filter_complex "[0:v]fps=15,scale=iw*${scale}/100:ih*${scale}/100:flags=lanczos[v];[v][1:v]paletteuse" output.gif`;
  }

  try {
    console.log('Generating palette...');
    console.log('Running:', ffmpegCmd1);
    const { stdout: stdout1, stderr: stderr1 } = await exec(ffmpegCmd1);
    if (stderr1) console.log('Palette stderr:', stderr1);
    
    console.log('Creating GIF...');
    console.log('Running:', ffmpegCmd2);
    const { stdout: stdout2, stderr: stderr2 } = await exec(ffmpegCmd2);
    if (stderr2) console.log('GIF stderr:', stderr2);
    
    console.log('Cleaning up...');
    await exec('del palette.png'); // Use 'del' for Windows instead of 'rm'
    
    console.log('GIF created: output.gif');
    
  } catch (e) {
    console.error('Error occurred:');
    console.error('Command that failed:', e.cmd);
    console.error('Exit code:', e.code);
    if (e.stderr) console.error('Error output:', e.stderr);
  }
})();