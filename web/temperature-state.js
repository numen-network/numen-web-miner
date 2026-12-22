let value=null,at=0;export function updateTemperature(v){value=Number.isFinite(v)?v:null;at=Date.now();}export function latestTemperature(){return Date.now()-at<2500?value:null;}
