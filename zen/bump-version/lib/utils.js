const { execFileSync } = require('child_process')
const fs = require('fs');
const semver = require('semver')

class utils {

    // Validate caller-supplied versions before any repository operation.
    static normalizeBumpVersion(version) {
        if (typeof version !== 'string' || version !== version.trim()) {
            throw new Error('Invalid version: expected MAJOR, MINOR, PATCH or a semantic version')
        }
        const level = version.toUpperCase()
        if (['MAJOR', 'MINOR', 'PATCH'].includes(level)) {
            return level
        }
        if (!semver.valid(version)) {
            throw new Error('Invalid version: expected MAJOR, MINOR, PATCH or a semantic version')
        }
        return version
    }

	static sh(prog, args = [], options = {}) {
        return execFileSync(prog, args, options).toString().trim()
	}
	
	static sleep(ms) {
        return new Promise((resolve) => {
            setTimeout(resolve, ms);
        });
    }

    static dateTimeNow() {
        return (new Date()).toISOString().split('.')[0].replace(/[^0-9]/g, "")
    }
	
	static parseSemanticVersion(version) {
        var versionJson = {}
        versionJson['major'] = semver.major(version)
        versionJson['minor'] = semver.minor(version)
        versionJson['patch'] = semver.patch(version)
        const prerelease = semver.prerelease(version);
        versionJson['prerelease'] = prerelease ? (Array.isArray(prerelease) ? prerelease.join('.') : String(prerelease)) : ''
        return versionJson
    }
	
	static combineSemanticVersion(versionJson) {
        let version = `${versionJson['major']}.${versionJson['minor']}.${versionJson['patch']}`;
        if (versionJson['prerelease']) {
            version += `-${versionJson['prerelease']}`;
        }

        return version;
    }

	static fileExists(path, quiet) {
        try {
            fs.accessSync(path, fs.constants.F_OK)
            if (!quiet) {console.log(`${path} exists :D `)}
            return true
        } catch {
            if (!quiet) {console.warn(`${path} does not exist :(`)}
            return false
        }
    }
	
    static readFile(filePath) {
        return fs.readFileSync(filePath).toString();
    }

    static makeDir(dirPath) {
        fs.mkdirSync(dirPath, {recursive: true});
    }

	static findAllFiles(directory, pname){
        if (typeof pname !== "string" || pname.startsWith("-")) {
            throw Error("pname is not a string or starts with a dash");
        }
        return utils.sh("find", [".", "-name", pname], {cwd: directory})
            .split("\n")
            .filter(line => line && !line.split("/").includes("node_modules"))
	}
	
	
	static bumpPackageJson(packageFile, version){
		if (version == '') {
            version = 'MINOR';
        }
		
        const m = this.readFile(packageFile).match(/"version"\s*:\s*"([^"]+)"/);
        if (!m) {
            console.log(`Version is not defined in ${packageFile}`);
            return;
        }
        const oldVersion = m[1];
        let oldVersionParsed = this.parseSemanticVersion(oldVersion);

        switch (version.toUpperCase()) {
            case 'PATCH':
                oldVersionParsed['patch'] = parseInt(oldVersionParsed['patch'], 10) + 1;
                break;
            case 'MINOR':
                oldVersionParsed['minor'] = parseInt(oldVersionParsed['minor'], 10) + 1;
                break;
            case 'MAJOR':
                oldVersionParsed['major'] = parseInt(oldVersionParsed['major'], 10) + 1;
                break;
            default:
                oldVersionParsed = this.parseSemanticVersion(version);
                break;
        }
        const newVersion = this.combineSemanticVersion(oldVersionParsed);
		const data = fs.readFileSync(`${packageFile}`, {encoding:'utf8', flag:'r'});
		const newData = data.replace(`"version": "${oldVersion}"`, `"version": "${newVersion}"`)
		fs.writeFileSync(`${packageFile}`, newData);
		
	}
	
	static getNewVersion(packageFile){
        const m = this.readFile(packageFile).match(/"version"\s*:\s*"([^"]+)"/);
        return m ? `v${m[1]}` : '';
	}
}


module.exports = utils;
